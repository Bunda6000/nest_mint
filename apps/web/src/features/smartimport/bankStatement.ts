import { merchantKey } from './merchant';

/** A bank line: signed amount in hundredths (spending is negative). */
export interface BankRow {
  date: string;
  description: string;
  amount: number;
  key: string;
}

export interface ColumnMap {
  /** First row of data (the row after the header). */
  firstRow: number;
  date: number;
  description: number;
  /** One signed column, or -1 when debit and credit are separate. */
  amount: number;
  debit: number;
  credit: number;
}

/** A number as people write it: 1.234,56 or 1,234.56 or -500 or (500) or 500-. */
export function parseAmount(raw: string): number | null {
  let text = raw.replace(/[−–]/g, '-').replace(/[^\d.,()\-+]/g, '');
  if (text === '') return null;
  let negative = false;
  if (/^\(.*\)$/.test(text)) {
    negative = true;
    text = text.slice(1, -1);
  }
  if (text.startsWith('-')) {
    negative = !negative;
    text = text.slice(1);
  } else if (text.endsWith('-')) {
    negative = !negative;
    text = text.slice(0, -1);
  }
  text = text.replace(/^\+/, '');
  const lastComma = text.lastIndexOf(',');
  const lastDot = text.lastIndexOf('.');
  if (lastComma >= 0 && lastDot >= 0) {
    const decimal = lastComma > lastDot ? ',' : '.';
    const thousands = decimal === ',' ? '.' : ',';
    text = text.split(thousands).join('').replace(decimal, '.');
  } else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? ',' : '.';
    const parts = text.split(sep);
    const tail = parts[parts.length - 1]!;
    const thousands =
      parts.length > 2 || (tail.length === 3 && parts[0]!.length <= 3 && parts[0] !== '0');
    text = thousands ? parts.join('') : parts.slice(0, -1).join('') + '.' + tail;
  }
  const value = Number(text);
  if (!Number.isFinite(value) || text === '' || text === '.') return null;
  return negative ? -value : value;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** A day as "YYYY-MM-DD" from d.m.yyyy, d/m/yyyy, d-m-yyyy or yyyy-mm-dd (day first, as in Macedonia). */
export function parseDate(raw: string): string | null {
  const text = raw.trim();
  let y: number, m: number, d: number;
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/.exec(text);
  if (match) {
    y = Number(match[1]);
    m = Number(match[2]);
    d = Number(match[3]);
  } else {
    match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})(?!\d)/.exec(text);
    if (!match) return null;
    d = Number(match[1]);
    m = Number(match[2]);
    y = Number(match[3]);
    if (y < 100) y += 2000;
  }
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    return null;
  if (y < 2000) return null;
  return `${y}-${pad(m)}-${pad(d)}`;
}

const HEADERS = {
  date: /dat(e|um)|датум|booking|valuta|валута/i,
  description:
    /desc|opis|опис|namena|намена|naziv|назив|detail|payee|merchant|counterpart|partner|primatel|прим|цел|memo|narrat|објаснување/i,
  amount: /^(amount|iznos|износ|suma|сума|vrednost|вредност)/i,
  debit: /debit|дебит|isplata|исплата|rashod|расход|должи|outflow|withdraw|paid out|задолж|трошок/i,
  credit: /credit|кредит|uplata|уплата|prihod|приход|побарува|inflow|deposit|paid in|одобр/i,
} as const;

/** Finds which column is which, from the header row when there is one, else from what the cells look like. */
export function detectColumns(rows: string[][]): ColumnMap | null {
  const width = Math.max(0, ...rows.slice(0, 20).map((r) => r.length));
  for (let h = 0; h < Math.min(rows.length, 15); h++) {
    const cells = rows[h]!;
    const find = (re: RegExp) => cells.findIndex((c) => re.test(c));
    const date = find(HEADERS.date);
    if (date < 0) continue;
    const amount = find(HEADERS.amount);
    const debit = find(HEADERS.debit);
    const credit = find(HEADERS.credit);
    if (amount < 0 && debit < 0 && credit < 0) continue;
    let description = find(HEADERS.description);
    if (description < 0 || description === date) {
      description = cells.findIndex(
        (_, i) => i !== date && i !== amount && i !== debit && i !== credit,
      );
    }
    if (description < 0) continue;
    return { firstRow: h + 1, date, description, amount, debit, credit };
  }
  // No header: guess from content.
  const body = rows.slice(0, 30);
  const score = (test: (c: string) => boolean) =>
    Array.from(
      { length: width },
      (_, i) => body.filter((r) => r[i] !== undefined && test(r[i]!)).length,
    );
  const dates = score((c) => parseDate(c) !== null);
  const numbers = score((c) => parseAmount(c) !== null && /\d/.test(c) && parseDate(c) === null);
  const date = dates.indexOf(Math.max(...dates));
  const amount = numbers.indexOf(Math.max(...numbers));
  if (date < 0 || amount < 0 || dates[date]! < 2 || numbers[amount]! < 2) return null;
  const textLen = Array.from({ length: width }, (_, i) =>
    body.reduce((sum, r) => sum + (i === date || i === amount ? 0 : (r[i] ?? '').length), 0),
  );
  const description = textLen.indexOf(Math.max(...textLen));
  if (description < 0 || textLen[description] === 0) return null;
  return { firstRow: 0, date, description, amount, debit: -1, credit: -1 };
}

/**
 * The rows of the file as bank lines. `positiveIsSpending` is for files that list all amounts
 * without signs: then positive numbers are spending (the user is asked which way it is).
 */
export function readBankRows(
  rows: string[][],
  map: ColumnMap,
  positiveIsSpending = false,
): BankRow[] {
  const out: BankRow[] = [];
  for (const row of rows.slice(map.firstRow)) {
    const date = parseDate(row[map.date] ?? '');
    if (!date) continue;
    let amount: number | null = null;
    if (map.amount >= 0) {
      amount = parseAmount(row[map.amount] ?? '');
      if (amount !== null && positiveIsSpending) amount = -amount;
    }
    if ((amount === null || amount === 0) && (map.debit >= 0 || map.credit >= 0)) {
      const debit = map.debit >= 0 ? parseAmount(row[map.debit] ?? '') : null;
      const credit = map.credit >= 0 ? parseAmount(row[map.credit] ?? '') : null;
      if (debit) amount = -Math.abs(debit);
      else if (credit) amount = Math.abs(credit);
    }
    if (amount === null || amount === 0) continue;
    const description = (row[map.description] ?? '').replace(/\s+/g, ' ').trim();
    out.push({
      date,
      description,
      amount: Math.round(amount * 100),
      key: merchantKey(description),
    });
  }
  return out;
}

/** True when no amount in the file is negative, so the signs cannot tell spending from income. */
export const hasNoSigns = (rows: BankRow[]) => rows.length > 0 && rows.every((r) => r.amount > 0);
