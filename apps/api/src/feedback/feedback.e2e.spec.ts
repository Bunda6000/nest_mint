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

  describe('pictures', () => {
    const jpeg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]).toString('base64');

    it('stores a picture and serves it from its token without a login', async () => {
      const user = await e2e.newUser();
      const response = await e2e
        .post('/feedback', user, {
          kind: 'bug',
          message: 'With a picture',
          attachments: [{ data: jpeg }],
        })
        .expect(201);
      const { id } = response.body as FeedbackResponse;

      const stored = await e2e.prisma.feedbackAttachment.findFirstOrThrow({
        where: { feedbackId: id },
      });
      expect(stored.userId).toBe(user.id);
      const served = await e2e
        .http()
        .get(`/api/v1/feedback/attachments/${stored.token}`)
        .buffer(true)
        .parse((res, done) => {
          const chunks: Buffer[] = [];
          res.on('data', (c: Buffer) => chunks.push(c));
          res.on('end', () => done(null, Buffer.concat(chunks)));
        })
        .expect(200)
        .expect('Content-Type', /image\/jpeg/);
      expect((served.body as Buffer).toString('base64')).toBe(jpeg);
    });

    it('does not serve an unknown token', async () => {
      await e2e
        .http()
        .get('/api/v1/feedback/attachments/' + 'a'.repeat(32))
        .expect(404);
      await e2e.http().get('/api/v1/feedback/attachments/short').expect(404);
    });

    it('rejects a file that is not a JPEG and more than three pictures', async () => {
      const user = await e2e.newUser();
      const html = Buffer.from('<script>alert(1)</script>').toString('base64');
      await e2e
        .post('/feedback', user, {
          kind: 'bug',
          message: 'Not a picture',
          attachments: [{ data: html }],
        })
        .expect(400);
      await e2e
        .post('/feedback', user, {
          kind: 'bug',
          message: 'Too many pictures',
          attachments: [{ data: jpeg }, { data: jpeg }, { data: jpeg }, { data: jpeg }],
        })
        .expect(400);
    });
  });
});
