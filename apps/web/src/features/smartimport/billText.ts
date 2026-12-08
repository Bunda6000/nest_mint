import { parseAmount, parseDate } from './bankStatement';
import { merchantKey } from './merchant';

export interface ReadBill {
  merchant: string;
  amount: number | null;
  currency: 'MKD' | 'EUR';
  /** "YYYY-MM-DD" or null when no date was found. */
  date: string | null;
}

const TOTAL =
  /(total|[pnп][pр][oо][mм][eе][tт]|вкупен\s*промет|вкупно|vkupen\s*promet|за\s*плаќање|за\s*плаќ|износ\s*за|amount\s*due|sum|сума|zbir|vkupno|za\s*plakanje|iznos)/i;
/** Lines every fiscal receipt starts with, which say nothing about who sold. */
const GENERIC = /фискал|сметка|fiskal|smetka|receipt|касов|копија|копи[ја]/i;
const COMPANY = /дооел|доо\b|\bад\b|јп\b|трговско|магазин|d\.?o\.?o|ltd|gmbh/i;
const NUMBER = /\d[\d.,\s]*\d|\d/g;

/** The amounts on a line, ignoring dates and things like tax percentages. */
function amountsIn(line: string): number[] {
  // Receipt printers slash their zeros, which OCR reads as 8: "2813,88" is "2813,00".
  const fixed = line.replace(/([.,])(88|08|80)(?!\d)/g, '$100');
  const withoutDates = fixed.replace(/\d{1,4}[./-]\d{1,2}[./-]\d{2,4}/g, ' ');
  const found: number[] = [];
  for (const match of withoutDates.matchAll(NUMBER)) {
    const text = match[0].replace(/\s+/g, '');
    if (!/[.,]\d{1,2}$/.test(text) && text.length > 7) continue;
    const value = parseAmount(text);
    if (value !== null && value > 0) found.push(value);
  }
  return found;
}

/**
 * Pulls the merchant, total, date and currency out of the text OCR read from a bill. It is a best
 * guess: the person always confirms or fixes it before anything is saved.
 */
export function readBillText(text: string): ReadBill {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const currency: 'MKD' | 'EUR' =
    /€|\beur\b/i.test(text) && !/ден|mkd|\bden\b/i.test(text) ? 'EUR' : 'MKD';

  let amount: number | null = null;
  for (let i = lines.length - 1; i >= 0 && amount === null; i--) {
    const line = lines[i]!;
    if (!TOTAL.test(line) || /ддв|dds|vat|tax|македон|make[dд]/i.test(line)) continue;
    const here = amountsIn(line);
    const next = i + 1 < lines.length ? amountsIn(lines[i + 1]!) : [];
    const candidates = here.length ? here : next;
    if (candidates.length) amount = Math.max(...candidates);
  }
  // The same total is printed again on the payment line (card or cash). When the two disagree only in
  // the cents, one of them was misread; whole denars are what shops almost always charge.
  if (amount !== null) {
    for (const line of lines) {
      if (!/картич|готовин|kartic|gotovin|card|cash/i.test(line)) continue;
      for (const other of amountsIn(line)) {
        if (Math.trunc(other) === Math.trunc(amount) && other !== amount && other % 1 === 0) {
          amount = other;
        }
      }
    }
  }
  if (amount === null) {
    // No "total" line was read. The total is printed several times (sum, tax base, payment), so the
    // amount that shows up most often, with cents, is the best guess; the biggest breaks ties.
    const counts = new Map<number, number>();
    for (const line of lines) {
      if (/ддв|dds|vat|tax/i.test(line)) continue;
      for (const m of line
        .replace(/([.,])(88|08|80)(?!\d)/g, '$100')
        .matchAll(/\d[\d\s]*[.,]\d{2}(?!\d)/g)) {
        const v = parseAmount(m[0].replace(/\s+/g, ''));
        if (v !== null && v > 0) counts.set(v, (counts.get(v) ?? 0) + 1);
      }
    }
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
    if (ranked.length) amount = ranked[0]![0];
  }

  let date: string | null = null;
  for (const line of lines) {
    for (const match of line.matchAll(/\d{1,4}[./-]\d{1,2}[./-]\d{2,4}/g)) {
      // A slashed zero read as 8 turns the year 2026 into 2826.
      const parsed = parseDate(match[0].replace(/[./-]2[1-9](\d\d)$/, (m, yy) => `${m[0]}20${yy}`));
      if (parsed) {
        date = parsed;
        break;
      }
    }
    if (date) break;
  }

  const usable = (l: string) => {
    const letters = l.match(/\p{L}/gu)?.length ?? 0;
    return (
      letters >= 3 &&
      letters / l.replace(/\s/g, '').length > 0.6 &&
      !/^\d/.test(l) &&
      !GENERIC.test(l) &&
      merchantKey(l) !== ''
    );
  };
  const top = lines.slice(0, 8);
  // A company line (ДООЕЛ, ДОО, АД, d.o.o.) names the seller better than a bare first line does.
  const merchantLine = top.find((l) => usable(l) && COMPANY.test(l)) ?? top.find(usable) ?? '';
  const merchant = merchantLine.replace(/\s+/g, ' ').slice(0, 60);

  return { merchant, amount, currency, date };
}
