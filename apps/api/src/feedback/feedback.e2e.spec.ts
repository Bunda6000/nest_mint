import type { FeedbackResponse } from '@pennypeak/shared';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { E2eHarness } from '../testing/e2e.js';

// Needs a migrated PostgreSQL database (CI provides one). Skipped when DATABASE_URL is unset.
describe.skipIf(!process.env.DATABASE_URL)('feedback', () => {
  const e2e = new E2eHarness('@feedback-test.example');
  beforeAll(() => e2e.start());
  afterAll(() => e2e.stop());

  it('needs a login', async () => {
    await e2e
      .http()
      .post('/api/v1/feedback')
      .send({ kind: 'bug', message: 'It is broken' })
      .expect(401);
  });

  it('rejects an empty or unknown kind of feedback', async () => {
    const user = await e2e.newUser();
    await e2e.post('/feedback', user, { kind: 'bug', message: '  ' }).expect(400);
    await e2e.post('/feedback', user, { kind: 'rant', message: 'This is long enough' }).expect(400);
    await e2e.post('/feedback', user, { kind: 'bug', message: 'x'.repeat(2001) }).expect(400);
  });

  it('saves the feedback for the person who sent it', async () => {
    const user = await e2e.newUser();
    const response = await e2e
      .post('/feedback', user, {
        kind: 'suggestion',
        message: 'Please add dark mode',
        page: '/goals',
      })
      .expect(201);
    const { id } = response.body as FeedbackResponse;

    const row = await e2e.prisma.feedback.findUniqueOrThrow({ where: { id } });
    expect(row).toMatchObject({
      userId: user.id,
      kind: 'suggestion',
      message: 'Please add dark mode',
      page: '/goals',
    });
  });
});
