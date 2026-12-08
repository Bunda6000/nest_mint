/**
 * Reads a forwarded bill email: is it an invoice or a payment confirmation, and what are its amount,
 * due date and the number that identifies the bill. It only reads; nothing is saved from here, and
 * the person confirms what it found. Money is in hundredths, dates are "YYYY-MM-DD".
 */

export type EmailKind = 'invoice' | 'payment' | 'unknown';
export type EmailSender = 'vodovod' | 'telekom' | 'generic';

export interface PaidItem {
  /** The invoice (water) or account (Telekom) number this payment is for. */
  reference: string;
  amountMinor: number | null;
  /** "YYYY-MM" the invoice belongs to, when the email says. */
  period: string | null;
}

export interface ReadEmail {
  kind: EmailKind;
  sender: EmailSender;
  amountMinor: number | null;
  /** Invoices: the last day to pay. */
  dueDate: string | null;
  /** Payments: the day it was paid, when the email says. */
  paidOn: string | null;
  /** Invoices: the number that a payment confirmation will repeat. */
  reference: string | null;
  /** The customer or subscriber number: the same on every bill of one supplier. */
  customerRef: string | null;
  /** Payments: every invoice the payment covered. */
  paid: PaidItem[];
  /** Invoice says it includes late interest. */
  hasInterest: boolean;
}

export interface EmailInput {
  from: string;
  subject: string;
  /** The readable text of the email (HTML already turned into text). */
  text: string;
}

/** One line, single spaces: the layouts differ but the sentences do not. */
export function squash(text: string): string {
  return text
    .replace(/[\u00a0\u2000-\u200b]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * "999.00", "4.520,00", "1,818.00" and "4520" all mean what they look like: the last separator
 * followed by exactly two digits is the decimal point, any other separator groups thousands.
 */
export function parseMoney(raw: string): number | null {
  const text = raw.replace(/\s/g, '');
  if (!/^\d[\d.,]*$/.test(text)) return null;
  const decimal = /[.,](\d{2})$/.exec(text);
  const whole = (decimal ? text.slice(0, -3) : text).replace(/[.,]/g, '');
  const cents = decimal ? decimal[1]! : '00';
  const value = Number(whole + cents);
  return Number.isSafeInteger(value) && value > 0 ? value : null;
}

/** "20.12.2026" or "20/12/2026" to "2026-12-20"; null when it is not a real day. */
export function parseDay(raw: string): string | null {
  const m = /^(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(raw.trim());
  if (!m) return null;
  const [d, mo, y] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== mo - 1 || date.getUTCDate() !== d) {
    return null;
  }
  return `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function period(raw: string): string | null {
  const m = /^(\d{1,2})[-/](\d{4})$/.exec(raw);
  if (!m || Number(m[1]) < 1 || Number(m[1]) > 12) return null;
  return `${m[2]}-${m[1]!.padStart(2, '0')}`;
}

const EMPTY: ReadEmail = {
  kind: 'unknown',
  sender: 'generic',
  amountMinor: null,
  dueDate: null,
  paidOn: null,
  reference: null,
  customerRef: null,
  paid: [],
  hasInterest: false,
};

const PAYMENT_WORDS =
  /потврда за (извршена )?(уплата|плаќање)|успешно плаќање|плаќањето е успешно|платено|payment (confirmation|received)|paid/i;
const INVOICE_WORDS =
  /достава на сметка|електронска сметка|е-сметка|сметка за месец|фактура|invoice|bill\b/i;

function senderOf(from: string): EmailSender {
  const f = from.toLowerCase();
  if (f.includes('vodovod-skopje.com.mk')) return 'vodovod';
  if (f.includes('telekom.mk')) return 'telekom';
  return 'generic';
}

function kindOf(subject: string, body: string): EmailKind {
  // The subject decides first: "Потврда за плаќање" is a payment even though the body says "сметка".
  if (PAYMENT_WORDS.test(subject)) return 'payment';
  if (INVOICE_WORDS.test(subject)) return 'invoice';
  if (PAYMENT_WORDS.test(body)) return 'payment';
  if (INVOICE_WORDS.test(body)) return 'invoice';
  return 'unknown';
}

function readVodovod(kind: EmailKind, body: string): Partial<ReadEmail> {
  if (kind === 'invoice') {
    const m =
      /сметка за месец (\d{1,2}-\d{4}) со број (\d+) и рок на плаќање (\d{1,2}\.\d{1,2}\.\d{4}) за број на претплатник (\d+) изнесува ([\d.,]+) денари/i.exec(
        body,
      );
    if (!m) return {};
    return {
      dueDate: parseDay(m[3]!),
      reference: m[2]!,
      customerRef: m[4]!,
      amountMinor: parseMoney(m[5]!),
    };
  }
  if (kind === 'payment') {
    const total = /во износ од:? ([\d.,]+) денари/i.exec(body);
    const paid: PaidItem[] = [];
    for (const row of body.matchAll(/(\d{5,8}) (\d{10,16}) (\d{1,2}-\d{4}) ([\d.,]+)/g)) {
      paid.push({
        reference: row[2]!,
        amountMinor: parseMoney(row[4]!),
        period: period(row[3]!),
      });
    }
    return {
      amountMinor: total ? parseMoney(total[1]!) : null,
      customerRef: /(\d{5,8}) \d{10,16} \d{1,2}-\d{4}/.exec(body)?.[1] ?? null,
      paid,
    };
  }
  return {};
}

function readTelekom(kind: EmailKind, body: string): Partial<ReadEmail> {
  if (kind === 'invoice') {
    const account = /Број на сметка: (\d{8,16})/.exec(body);
    const due = /Рок за плаќање: (\d{1,2}\.\d{1,2}\.\d{4})/.exec(body);
    const amount = /Износ: ([\d.,]+) ден/.exec(body);
    const customer = /Код на претплатник: ([\d.]+)/.exec(body);
    return {
      reference: account?.[1] ?? null,
      dueDate: due ? parseDay(due[1]!) : null,
      amountMinor: amount ? parseMoney(amount[1]!) : null,
      customerRef: customer?.[1] ?? null,
    };
  }
  if (kind === 'payment') {
    const day = /извршено на (\d{1,2}\.\d{1,2}\.\d{4})/.exec(body);
    const total = /Вкупен износ: ([\d.,]+) ден/.exec(body);
    const paid: PaidItem[] = [];
    for (const row of body.matchAll(/(?:^| )\d{1,2} (\d{8,16}) .{0,60}? ([\d.]+,\d{2}) ПЛАТЕНО/g)) {
      paid.push({ reference: row[1]!, amountMinor: parseMoney(row[2]!), period: null });
    }
    return {
      paidOn: day ? parseDay(day[1]!) : null,
      amountMinor: total ? parseMoney(total[1]!) : null,
      paid,
    };
  }
  return {};
}

/** Any other sender: only what the words say, so it is shown as a guess for the person to check. */
function readGeneric(kind: EmailKind, body: string): Partial<ReadEmail> {
  const amount =
    /(?:вкупно за плаќање|за плаќање|износ|вкупен износ|amount due|total due|total|amount)[: ]+(?:е |од )?([\d][\d.,]*)(?= ?(?:ден|mkd|eur|€|денари|$|\.? ))/i.exec(
      body,
    );
  const due = /(?:рок (?:на|за) плаќање|due(?: date)?)[: ]+(\d{1,2}[./]\d{1,2}[./]\d{4})/i.exec(
    body,
  );
  const number = /(?:број на (?:сметка|фактура)|invoice (?:no|number)\.?)[: #]+(\w[\w-]{3,})/i.exec(
    body,
  );
  return {
    amountMinor: amount ? parseMoney(amount[1]!) : null,
    dueDate: kind === 'invoice' && due ? parseDay(due[1]!) : null,
    reference: kind === 'invoice' ? (number?.[1] ?? null) : null,
  };
}

export function readEmail(input: EmailInput): ReadEmail {
  const body = squash(input.text);
  const sender = senderOf(input.from);
  const kind = kindOf(squash(input.subject), body);
  const found =
    sender === 'vodovod'
      ? readVodovod(kind, body)
      : sender === 'telekom'
        ? readTelekom(kind, body)
        : readGeneric(kind, body);
  return {
    ...EMPTY,
    ...found,
    kind,
    sender,
    hasInterest: kind === 'invoice' && /камата/i.test(body),
  };
}
