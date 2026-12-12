import type { CategoriesResponse, ExportResponse } from '@pennypeak/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type E2eUser, E2eHarness } from '../testing/e2e.js';

// Needs a migrated PostgreSQL database (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)('data export', () => {
  const e2e = new E2eHarness('@export-test.example');

  beforeAll(() => e2e.start());
  afterAll(() => e2e.stop());

  async function addExpense(user: E2eUser, amountMinor: number, occurredOn: string) {
    const { groups } = (await e2e.get('/categories', user).expect(200)).body as CategoriesResponse;
    const category = groups.flatMap((g) => g.categories)[0]!;
    await e2e
      .post('/transactions', user, { categoryId: category.id, amountMinor, occurredOn })
      .expect(201);
  }

  it('needs a login', async () => {
    await e2e.http().get('/api/v1/export').expect(401);
  });

  it("gives back the person's own expenses and income, newest first, and nobody else's", async () => {
    const alice = await e2e.newUser();
    const bob = await e2e.newUser();
    await addExpense(alice, 1000, '2026-10-01');
    await addExpense(alice, 2500, '2026-11-01');
    await addExpense(bob, 999_999, '2026-11-02');
    await e2e
      .post('/income', alice, {
        recurrence: 'monthly',
        name: 'Salary',
        amountMinor: 120_000,
        startMonth: '2026-01',
        payDay: 25,
      })
      .expect(201);

    const mine = (await e2e.get('/export', alice).expect(200)).body as ExportResponse;
    expect(mine.transactions.map((t) => t.amountMinor)).toEqual([2500, 1000]);
    expect(mine.income.map((i) => i.name)).toEqual(['Salary']);
    expect(mine.currency).toMatch(/^[A-Z]{3}$/);
    expect(new Date(mine.exportedAt).getTime()).toBeGreaterThan(0);

    const his = (await e2e.get('/export', bob).expect(200)).body as ExportResponse;
    expect(his.transactions.map((t) => t.amountMinor)).toEqual([999_999]);
    expect(his.income).toEqual([]);
  });
});
