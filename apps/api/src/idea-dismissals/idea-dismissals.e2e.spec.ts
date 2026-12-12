import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { E2eHarness } from '../testing/e2e.js';

// Needs a migrated PostgreSQL database (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)('idea dismissals', () => {
  const e2e = new E2eHarness('@dismissals-test.example');

  beforeAll(() => e2e.start());
  afterAll(() => e2e.stop());

  const ids = async (user: Awaited<ReturnType<typeof e2e.newUser>>) =>
    ((await e2e.get('/coach/dismissed-ideas', user).expect(200)).body as { ids: string[] }).ids;

  it('needs a login', async () => {
    await e2e.http().get('/api/v1/coach/dismissed-ideas').expect(401);
  });

  it('keeps "Not now" per person, repeats safely, and undoes', async () => {
    const user = await e2e.newUser();
    const other = await e2e.newUser();
    expect(await ids(user)).toEqual([]);
    await e2e.put('/coach/dismissed-ideas', user, { ids: ['trim:a', 'top:b'] }).expect(204);
    await e2e.put('/coach/dismissed-ideas', user, { ids: ['trim:a'] }).expect(204);
    expect((await ids(user)).sort()).toEqual(['top:b', 'trim:a']);
    expect(await ids(other)).toEqual([]);
    await e2e.delete('/coach/dismissed-ideas', user, { ids: ['trim:a'] }).expect(204);
    expect(await ids(user)).toEqual(['top:b']);
    await e2e.delete('/coach/dismissed-ideas', other, { ids: ['top:b'] }).expect(204);
    expect(await ids(user)).toEqual(['top:b']);
  });

  it('rejects empty, oversized and malformed lists', async () => {
    const user = await e2e.newUser();
    await e2e.put('/coach/dismissed-ideas', user, { ids: [] }).expect(400);
    await e2e.put('/coach/dismissed-ideas', user, { ids: ['x'.repeat(121)] }).expect(400);
    await e2e.put('/coach/dismissed-ideas', user, { ids: 'trim:a' }).expect(400);
  });

  it('keeps only the most recent 200', async () => {
    const user = await e2e.newUser();
    const many = Array.from({ length: 200 }, (_, i) => `idea:${i}`);
    await e2e.put('/coach/dismissed-ideas', user, { ids: many }).expect(204);
    await e2e.put('/coach/dismissed-ideas', user, { ids: ['idea:new'] }).expect(204);
    const kept = await ids(user);
    expect(kept).toHaveLength(200);
    expect(kept).toContain('idea:new');
  });
});
