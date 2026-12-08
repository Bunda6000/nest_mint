import { HttpException } from '@nestjs/common';
import { beforeEach, describe, expect, it } from 'vitest';
import { BillsService } from '../bills/bills.service.js';
import { DEFAULT_CATEGORY_GROUPS } from '../categories/categories.seed.js';
import { ObligationsService } from '../obligations/obligations.service.js';
import { InMemoryBills } from '../testing/bills-fake.js';
import { FakeClock, InMemoryCategories } from '../testing/fakes.js';
import { InMemoryInbox } from '../testing/inbox-fake.js';
import { InMemoryObligations } from '../testing/obligations-fake.js';
import { InMemoryTransactions } from '../testing/transactions-fake.js';
import { addressFor, InboundEmailService, tokenFromAddress } from './inbound-email.service.js';
import { isInboundAuthorized } from './inbound-email.controller.js';

const A = 'user-a';
const B = 'user-b';

// Invented numbers, laid out like the real emails.
const TELEKOM_INVOICE = {
  from: 'e-smetka@smetki.telekom.mk',
  subject: 'Вашата електронска сметка за интегрирани услуги',
  text: `Код на претплатник:
1.00000001
Број на сметка:
100000000001
Рок за плаќање:
21.12.2026
Износ:
4520 ден.`,
};
const TELEKOM_PAYMENT = {
  from: 'esmetka@telekom.mk',
  subject: 'Потврда за плаќање',
  text: `Вашето електронско плаќање е успешно извршено на 05.11.2026 09:57.
1
100000000001
Сметка за мобилни или интегрирани услуги
4.520,00
ПЛАТЕНО
Вкупен износ:
4.520,00 ден.`,
};

let inbox: InMemoryInbox;
let obligations: InMemoryObligations;
let obligationsService: ObligationsService;
let categories: InMemoryCategories;
let bills: BillsService;
let service: InboundEmailService;

beforeEach(async () => {
  categories = new InMemoryCategories();
  await categories.seedDefaultsOnce(A, DEFAULT_CATEGORY_GROUPS);
  await categories.seedDefaultsOnce(B, DEFAULT_CATEGORY_GROUPS);
  const clock = new FakeClock(); // 2026-11-08
  const nameOf = (userId: string, id: string) =>
    categories.categories.find((c) => c.userId === userId && c.id === id)!.name;
  obligations = new InMemoryObligations(nameOf, () => clock.now().toISOString().slice(0, 7));
  const transactions = new InMemoryTransactions(nameOf);
  obligationsService = new ObligationsService(obligations, categories);
  const billRecords = new InMemoryBills(obligations, transactions);
  bills = new BillsService(billRecords, obligations, clock);
  inbox = new InMemoryInbox();
  service = new InboundEmailService(inbox, billRecords, bills, clock);
});

async function phoneBill(month = '2026-12') {
  const o = await obligationsService.create(A, {
    recurrence: 'monthly',
    name: 'Phone',
    payee: 'Telekom',
    categoryId: categories.categories.find((c) => c.userId === A && c.name === 'Electricity')!.id,
    expectedAmountMinor: 400_000,
    dueDay: 21,
    startMonth: '2026-12',
  } as never);
  await bills.generate(A, month);
  const list = (await bills.list(A, month)).bills;
  return { obligationId: o.id, bill: list.find((b) => b.obligationId === o.id)! };
}

async function failure(call: Promise<unknown>): Promise<HttpException> {
  try {
    await call;
  } catch (error) {
    if (error instanceof HttpException) return error;
    throw error;
  }
  throw new Error('Expected the call to fail');
}

describe('addresses', () => {
  it('builds the address from the domain setting and reads the token back', () => {
    expect(addressFor('abc12345', ' Example.COM ')).toBe('bills-abc12345@example.com');
    expect(addressFor('abc12345', undefined)).toBeNull();
    expect(tokenFromAddress('PennyPeak <bills-abc12345@example.com>')).toBe('abc12345');
    expect(tokenFromAddress('someone@example.com')).toBeNull();
  });

  it('checks the webhook secret in a safe way', () => {
    const secret = 'a-long-enough-secret-value';
    expect(isInboundAuthorized(secret, secret)).toBe(true);
    expect(isInboundAuthorized('wrong', secret)).toBe(false);
    expect(isInboundAuthorized(undefined, secret)).toBe(false);
    expect(isInboundAuthorized('short', 'short')).toBe(false);
    expect(isInboundAuthorized(secret, undefined)).toBe(false);
  });
});

describe('receive', () => {
  it('files a forwarded email under the owner of the address', async () => {
    const token = await inbox.tokenFor(A);
    const result = await service.receive({ to: `bills-${token}@x.test`, ...TELEKOM_INVOICE });
    expect(result).toEqual({ accepted: true });
    expect((await service.list(A)).items).toHaveLength(1);
    expect((await service.list(B)).items).toHaveLength(0);
  });

  it('drops mail for an unknown address without saying so', async () => {
    const result = await service.receive({ to: 'bills-unknown0000@x.test', ...TELEKOM_INVOICE });
    expect(result).toEqual({ accepted: false });
    expect(inbox.rows).toHaveLength(0);
  });

  it('ignores mail that is not about a bill, and the same email twice', async () => {
    await service.paste(A, { from: 'friend@x.test', subject: 'Lunch?', text: 'Are you free?' });
    expect(inbox.rows).toHaveLength(0);
    await service.paste(A, TELEKOM_INVOICE);
    expect(await service.paste(A, TELEKOM_INVOICE)).toEqual({ accepted: false });
    expect(inbox.rows).toHaveLength(1);
  });

  it('reads an HTML-only email', async () => {
    const html = `<html><body><p>Број на сметка:</p><p>100000000001</p><p>Рок за плаќање:</p><p>21.12.2026</p><p>Износ:</p><p>4520 ден.</p></body></html>`;
    await service.paste(A, {
      from: TELEKOM_INVOICE.from,
      subject: TELEKOM_INVOICE.subject,
      html,
    } as never);
    expect(inbox.rows[0]).toMatchObject({ kind: 'invoice', amountMinor: 452_000 });
  });
});

describe('confirming an invoice', () => {
  it('sets the real amount and invoice number on the chosen bill', async () => {
    const { bill } = await phoneBill();
    await service.paste(A, TELEKOM_INVOICE);
    const id = inbox.rows[0]!.id;
    const after = await service.confirm(A, id, [bill.id]);
    expect(after.items).toHaveLength(0);
    const updated = (await bills.list(A, '2026-12')).bills.find((b) => b.id === bill.id)!;
    expect(updated.actualAmountMinor).toBe(452_000);
    expect(updated.invoiceRef).toBe('100000000001');
    expect(inbox.rows[0]).toMatchObject({ status: 'applied' });
  });

  it('suggests the same obligation next time from the same sender', async () => {
    const { bill, obligationId } = await phoneBill();
    await service.paste(A, TELEKOM_INVOICE);
    await service.confirm(A, inbox.rows[0]!.id, [bill.id]);
    await service.paste(A, {
      ...TELEKOM_INVOICE,
      text: TELEKOM_INVOICE.text.replace('100000000001', '100000000002'),
    });
    const items = (await service.list(A)).items;
    expect(items).toHaveLength(1);
    expect(inbox.rows.at(-1)!.obligationId).toBeNull();
    // The earlier bill is the same obligation and month, so it is unpaid and suggested.
    expect(items[0]!.suggestedBillIds).toEqual([bill.id]);
    expect(obligationId).toBeTruthy();
  });

  it('refuses a second confirmation and a different user', async () => {
    const { bill } = await phoneBill();
    await service.paste(A, TELEKOM_INVOICE);
    const id = inbox.rows[0]!.id;
    expect((await failure(service.confirm(B, id, [bill.id]))).getStatus()).toBe(404);
    await service.confirm(A, id, [bill.id]);
    expect((await failure(service.confirm(A, id, [bill.id]))).getStatus()).toBe(409);
  });

  it('needs exactly one bill for an invoice', async () => {
    const { bill } = await phoneBill();
    await service.paste(A, TELEKOM_INVOICE);
    const id = inbox.rows[0]!.id;
    expect((await failure(service.confirm(A, id, [bill.id, bill.id]))).getStatus()).toBe(400);
  });
});

describe('confirming a payment', () => {
  it('suggests the bill by invoice number and marks it paid on the day in the email', async () => {
    const { bill } = await phoneBill();
    await bills.update(A, bill.id, { invoiceRef: '100000000001' });
    await service.paste(A, TELEKOM_PAYMENT);
    const item = (await service.list(A)).items[0]!;
    expect(item.kind).toBe('payment');
    expect(item.suggestedBillIds).toEqual([bill.id]);
    await service.confirm(A, item.id, [bill.id]);
    const paid = (await bills.list(A, '2026-12')).bills.find((b) => b.id === bill.id)!;
    expect(paid.paidOn).toBe('2026-11-05');
  });
});

describe('ignore', () => {
  it('removes the email from the list and keeps it from coming back', async () => {
    await service.paste(A, TELEKOM_INVOICE);
    const after = await service.ignore(A, inbox.rows[0]!.id);
    expect(after.items).toHaveLength(0);
    expect(inbox.rows[0]!.status).toBe('ignored');
  });
});
