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
  /(total|вкупно|за\s*плаќање|за\s*плаќ|износ\s*за|amount\s*due|sum|сума|zbir|vkupno|za\s*plakanje|iznos)/i;
const NUMBER = /\d[\d.,\s]*\d|\d/g;

/** The amounts on a line, ignoring dates and things like tax percentages. */
function amountsIn(line: string): number[] {
  const withoutDates = line.replace(/\d{1,4}[./-]\d{1,2}[./-]\d{2,4}/g, ' ');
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
    if (!TOTAL.test(line) || /ддв|dds|vat|tax|ддв/i.test(line)) continue;
    const here = amountsIn(line);
    const next = i + 1 < lines.length ? amountsIn(lines[i + 1]!) : [];
    const candidates = here.length ? here : next;
    if (candidates.length) amount = Math.max(...candidates);
  }
  if (amount === null) {
    const all = lines.flatMap(amountsIn).filter((v) => /[.,]\d{1,2}\b/.test(String(v)) || v >= 10);
    if (all.length) amount = Math.max(...all);
  }

  let date: string | null = null;
  for (const line of lines) {
    for (const match of line.matchAll(/\d{1,4}[./-]\d{1,2}[./-]\d{2,4}/g)) {
      const parsed = parseDate(match[0]);
      if (parsed) {
        date = parsed;
        break;
      }
    }
    if (date) break;
  }

  const merchantLine =
    lines
      .slice(0, 6)
      .find((l) => /\p{L}{3,}/u.test(l) && !/^\d/.test(l) && merchantKey(l) !== '') ?? '';
  const merchant = merchantLine.replace(/\s+/g, ' ').slice(0, 60);

  return { merchant, amount, currency, date };
}
