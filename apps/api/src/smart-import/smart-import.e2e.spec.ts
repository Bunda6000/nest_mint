import type {
  CategoriesResponse,
  CommitImportResponse,
  MerchantRulesResponse,
} from '@pennypeak/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type E2eUser, E2eHarness } from '../testing/e2e.js';

// Needs a migrated PostgreSQL database (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)('smart import', () => {
  const e2e = new E2eHarness('@smart-import-test.example');

  beforeAll(() => e2e.start());
  afterAll(() => e2e.stop());

  async function groceries(user: E2eUser): Promise<string> {
    const { groups } = (await e2e.get('/categories', user).expect(200)).body as CategoriesResponse;
    return groups.flatMap((g) => g.categories).find((c) => c.name === 'Groceries')!.id;
  }

  it('saves expenses, income and rules, and skips what is already saved', async () => {
    const user = await e2e.newUser();
    const categoryId = await groceries(user);
    const body = {
      expenses: [
        { categoryId, amountMinor: 1200, occurredOn: '2026-11-03', note: 'Tinex' },
        { categoryId, amountMinor: 1200, occurredOn: '2026-11-03', note: 'Tinex' },
      ],
      incomes: [{ name: 'Salary', amountMinor: 60000, receivedOn: '2026-11-05' }],
      rules: [
        { key: 'tinex', type: 'expense', categoryId },
        { key: 'salary acme', type: 'income' },
      ],
    };

    const first = (await e2e.post('/smart-import/commit', user, body).expect(201))
      .body as CommitImportResponse;
    expect(first).toEqual({ expensesAdded: 2, incomesAdded: 1, skipped: 0, rulesSaved: 2 });

    const again = (await e2e.post('/smart-import/commit', user, body).expect(201))
      .body as CommitImportResponse;
    expect(again).toMatchObject({ expensesAdded: 0, incomesAdded: 0, skipped: 3 });

    const { rules } = (await e2e.get('/smart-import/rules', user).expect(200))
      .body as MerchantRulesResponse;
    expect(rules.map((r) => r.key).sort()).toEqual(['salary acme', 'tinex']);
    expect(rules.find((r) => r.key === 'tinex')?.hits).toBe(2);
  });

  it('refuses a category that belongs to somebody else', async () => {
    const owner = await e2e.newUser();
    const other = await e2e.newUser();
    const categoryId = await groceries(owner);
    await e2e
      .post('/smart-import/commit', other, {
        expenses: [{ categoryId, amountMinor: 100, occurredOn: '2026-11-03' }],
      })
      .expect(400);
  });
});
