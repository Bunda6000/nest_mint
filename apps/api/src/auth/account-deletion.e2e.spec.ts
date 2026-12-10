import type { BillsResponse, CategoriesResponse, GoalResponse } from '@pennypeak/shared';
import { ErrorCode } from '@pennypeak/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type E2eUser, E2eHarness } from '../testing/e2e.js';

const PASSWORD = 'correct-horse-battery';
const THIS = new Date().toISOString().slice(0, 7);
const TODAY = new Date().toISOString().slice(0, 10);

// Needs a migrated PostgreSQL database (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)('deleting an account (DELETE /me)', () => {
  const e2e = new E2eHarness('@account-deletion-test.example');

  beforeAll(() => e2e.start());
  afterAll(() => e2e.stop());

  const deleteMe = (user: E2eUser, body: unknown) =>
    e2e
      .http()
      .delete('/api/v1/me')
      .set('Authorization', `Bearer ${user.token}`)
      .send(body as object);

  async function categoryId(user: E2eUser, name: string): Promise<string> {
    const { groups } = (await e2e.get('/categories', user).expect(200)).body as CategoriesResponse;
    const found = groups.flatMap((g) => g.categories).find((c) => c.name === name);
    if (!found) throw new Error(`No category ${name}`);
    return found.id;
  }

  /** Gives the user rows in as many tables as the API reaches: categories, a paid bill, a goal... */
  async function fillWithData(user: E2eUser): Promise<void> {
    const electricity = await categoryId(user, 'Electricity');
    await e2e
      .post('/obligations', user, {
        recurrence: 'monthly',
        name: 'Electricity',
        payee: 'EVN',
        categoryId: electricity,
        expectedAmountMinor: 4_500,
        dueDay: 15,
        startMonth: `${THIS}`,
      })
      .expect(201);
    await e2e.post(`/bills/generate?month=${THIS}`, user, {}).expect(200);
    const { bills } = (await e2e.get(`/bills?month=${THIS}`, user).expect(200))
      .body as BillsResponse;
    await e2e.post('/bills/pay', user, { billIds: bills.map((b) => b.id) }).expect(200);
    await e2e
      .post('/transactions', user, {
        categoryId: electricity,
        amountMinor: 1_200,
        occurredOn: TODAY,
      })
      .expect(201);
    const goal = (
      await e2e
        .post('/goals', user, { kind: 'target', name: 'Car', targetMinor: 120_000 })
        .expect(201)
    ).body as GoalResponse;
    await e2e
      .post(`/goals/${goal.id}/contributions`, user, { amountMinor: 5_000, occurredOn: TODAY })
      .expect(201);
    await e2e.prisma.merchantRule.create({
      data: { userId: user.id, key: 'shop', type: 'expense', categoryId: electricity },
    });
    await e2e.prisma.trustedSender.create({
      data: { userId: user.id, fromAddress: 'bills@example.com' },
    });
  }

  /** Every row, in every table with a user_id column, that still belongs to the user. */
  async function rowsLeft(userId: string): Promise<Record<string, number>> {
    const tables = await e2e.prisma.$queryRaw<{ table_name: string }[]>`
      SELECT table_name FROM information_schema.columns
      WHERE table_schema = 'public' AND column_name = 'user_id'`;
    const left: Record<string, number> = {};
    for (const { table_name } of tables) {
      const [row] = await e2e.prisma.$queryRawUnsafe<{ n: bigint }[]>(
        `SELECT count(*) AS n FROM "${table_name}" WHERE user_id = $1::uuid`,
        userId,
      );
      if (Number(row!.n) > 0) left[table_name] = Number(row!.n);
    }
    const users = await e2e.prisma.user.count({ where: { id: userId } });
    if (users > 0) left.users = users;
    return left;
  }

  it('needs a login', async () => {
    await e2e.http().delete('/api/v1/me').send({ password: PASSWORD }).expect(401);
  });

  it('refuses a wrong password with 403, so the app keeps the session, and deletes nothing', async () => {
    const user = await e2e.newUser();
    const response = await deleteMe(user, { password: 'not-the-password' }).expect(403);
    expect((response.body as { error: { code: string } }).error.code).toBe(
      ErrorCode.InvalidCredentials,
    );
    await e2e.get('/me', user).expect(200);
  });

  it('asks for the password', async () => {
    const user = await e2e.newUser();
    await deleteMe(user, {}).expect(400);
    await e2e.get('/me', user).expect(200);
  });

  it('deletes the user and every row of theirs, ends their logins, and leaves others alone', async () => {
    const user = await e2e.newUser();
    const other = await e2e.newUser();
    await fillWithData(user);
    await fillWithData(other);
    const otherBefore = await rowsLeft(other.id);
    // The check below means something only if the user really had rows in many tables.
    expect(Object.keys(otherBefore).sort()).toEqual([
      'bills',
      'categories',
      'category_groups',
      'goal_contributions',
      'inbox_trusted_senders',
      'merchant_rules',
      'obligations',
      'refresh_tokens',
      'savings_goals',
      'transactions',
      'users',
    ]);

    const me = (await e2e.get('/me', user).expect(200)).body as { email: string };
    const login = await e2e
      .http()
      .post('/api/v1/auth/login')
      .send({ email: me.email, password: PASSWORD })
      .expect(200);
    const cookie = (login.headers['set-cookie'] as unknown as string[])
      .find((c) => c.startsWith('nm_refresh='))!
      .split(';')[0]!;

    const response = await deleteMe(user, { password: PASSWORD }).expect(204);
    const cleared = (response.headers['set-cookie'] as unknown as string[] | undefined) ?? [];
    expect(cleared.some((c) => c.startsWith('nm_refresh=;'))).toBe(true);

    expect(await rowsLeft(user.id)).toEqual({});
    expect(await rowsLeft(other.id)).toEqual(otherBefore);

    // No login survives: the saved session cannot be renewed and the email cannot log in.
    await e2e
      .http()
      .post('/api/v1/auth/refresh')
      .set('Origin', process.env.WEB_ORIGIN ?? 'http://localhost:5173')
      .set('Cookie', cookie)
      .expect(401);
    await e2e
      .http()
      .post('/api/v1/auth/login')
      .send({ email: me.email, password: PASSWORD })
      .expect(401);
    // The same email can sign up again as a new, empty account.
    await e2e
      .http()
      .post('/api/v1/auth/register')
      .send({ email: me.email, password: PASSWORD })
      .expect(201);
  });
});
