export type ParsedAmount =
  { status: 'empty' } | { status: 'invalid'; message: string } | { status: 'ok'; value: number };

/**
 * Reads typed text such as "1,250.50", "1.250,50", "12,5" or "1 250" as a number of units, or
 * null when it is not an amount. A dot or comma followed by one or two digits at the end is the
 * decimal mark; followed by exactly three digits it separates thousands ("1,250" and "1.250" are
 * both 1250). Spaces are ignored.
 */
export function readDecimal(text: string): { units: number; fraction: string } | null {
  const s = text.replace(/\s/g, '');
  if (!/^[\d.,]+$/.test(s) || !/\d/.test(s)) return null;
  const mark = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  let intPart = s;
  let fraction = '';
  if (mark >= 0) {
    const head = s.slice(0, mark);
    const tail = s.slice(mark + 1);
    if (tail.length === 3 || head.includes(s[mark]!))
      intPart = s; // thousands separators
    else if (tail.length <= 2) {
      intPart = head === '' ? '0' : head;
      fraction = tail;
    } else return null;
  }
  if (!/^\d+$/.test(intPart) && !/^\d{1,3}(?:[.,]\d{3})+$/.test(intPart)) return null;
  return { units: Number(intPart.replace(/[.,]/g, '')), fraction };
}

/**
 * Reads what was typed into an amount box as hundredths of the currency: "12.50" gives 1250.
 * More than two decimals are refused rather than rounded.
 */
export function parseAmount(text: string): ParsedAmount {
  if (text.trim() === '') return { status: 'empty' };
  const read = readDecimal(text);
  if (!read) return { status: 'invalid', message: 'Use digits only, for example 1250.50' };
  return { status: 'ok', value: read.units * 100 + Number(read.fraction.padEnd(2, '0')) };
}

/** Hundredths as editable text: 125050 → "1250.50", 125000 → "1250". */
export function editableAmount(minor: number): string {
  const sign = minor < 0 ? '-' : '';
  const abs = Math.abs(minor);
  const cents = abs % 100;
  const whole = Math.floor(abs / 100);
  return cents === 0 ? `${sign}${whole}` : `${sign}${whole}.${String(cents).padStart(2, '0')}`;
}

/** Typed text as hundredths, or null when blank or not an amount. A leading "-" is allowed on request. */
export function parseMinor(text: string, allowNegative = false): number | null {
  const trimmed = text.trim();
  const negative = allowNegative && trimmed.startsWith('-');
  const parsed = parseAmount(negative ? trimmed.slice(1) : trimmed);
  if (parsed.status !== 'ok') return null;
  return negative ? -parsed.value : parsed.value;
}
