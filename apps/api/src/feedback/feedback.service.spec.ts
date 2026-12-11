import { HttpException } from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { EmailMessage, EmailSender } from '../auth/email-sender.js';
import { FakeClock } from '../testing/fakes.js';
import type { FeedbackRepository, NewFeedback, SavedFeedback } from './feedback.repository.js';
import { DEFAULT_FEEDBACK_EMAIL, FEEDBACK_PER_HOUR, FeedbackService } from './feedback.service.js';

class InMemoryFeedback implements FeedbackRepository {
  readonly rows: Array<NewFeedback & { createdAt: Date }> = [];
  constructor(private readonly clock: FakeClock) {}

  async save(feedback: NewFeedback): Promise<SavedFeedback> {
    const createdAt = this.clock.now();
    this.rows.push({ ...feedback, createdAt });
    return { id: `id-${this.rows.length}`, createdAt, userEmail: 'sender@example.com' };
  }

  async countSince(userId: string, since: Date): Promise<number> {
    return this.rows.filter((r) => r.userId === userId && r.createdAt >= since).length;
  }
}

describe('FeedbackService', () => {
  let clock: FakeClock;
  let repo: InMemoryFeedback;
  let sent: EmailMessage[];
  let service: FeedbackService;
  const email: EmailSender = { send: async (m) => void sent.push(m) };
  const original = process.env.FEEDBACK_EMAIL_TO;

  beforeEach(() => {
    delete process.env.FEEDBACK_EMAIL_TO;
    clock = new FakeClock();
    repo = new InMemoryFeedback(clock);
    sent = [];
    service = new FeedbackService(repo, email, clock);
  });

  afterEach(() => {
    if (original === undefined) delete process.env.FEEDBACK_EMAIL_TO;
    else process.env.FEEDBACK_EMAIL_TO = original;
  });

  it('saves the feedback and emails it to the owner with the sender and screen', async () => {
    const result = await service.submit('u1', {
      kind: 'bug',
      message: 'The Ask button does nothing',
      page: '/coach',
    });

    expect(result).toEqual({ id: 'id-1' });
    expect(repo.rows[0]).toMatchObject({ userId: 'u1', kind: 'bug', page: '/coach' });
    expect(sent).toHaveLength(1);
    expect(sent[0]!.to).toBe(DEFAULT_FEEDBACK_EMAIL);
    expect(sent[0]!.subject).toBe('[PennyPeak] Bug report: The Ask button does nothing');
    expect(sent[0]!.text).toContain('sender@example.com');
    expect(sent[0]!.text).toContain('Screen: /coach');
    expect(sent[0]!.text).toContain('The Ask button does nothing');
  });

  it('sends to the address in FEEDBACK_EMAIL_TO when it is set', async () => {
    process.env.FEEDBACK_EMAIL_TO = ' hello@pennypeak.example ';
    await service.submit('u1', { kind: 'suggestion', message: 'Add dark mode please' });
    expect(sent[0]!.to).toBe('hello@pennypeak.example');
  });

  it('keeps the subject on one line and short', async () => {
    await service.submit('u1', {
      kind: 'other',
      message: `Line one\nBcc: x@y.z ${'a'.repeat(200)}`,
    });
    expect(sent[0]!.subject).not.toMatch(/[\r\n]/);
    expect(sent[0]!.subject.length).toBeLessThan(90);
  });

  it('stores no screen when none is given', async () => {
    await service.submit('u1', { kind: 'other', message: 'Just saying hello' });
    expect(repo.rows[0]!.page).toBeNull();
    expect(sent[0]!.text).toContain('Screen: not given');
  });

  it('refuses a flood from one person but not from another', async () => {
    for (let i = 0; i < FEEDBACK_PER_HOUR; i++) {
      await service.submit('u1', { kind: 'other', message: `Message number ${i}` });
    }
    await expect(
      service.submit('u1', { kind: 'other', message: 'One more message' }),
    ).rejects.toSatisfy((e) => e instanceof HttpException && e.getStatus() === 429);
    expect(sent).toHaveLength(FEEDBACK_PER_HOUR);

    await expect(
      service.submit('u2', { kind: 'other', message: 'A different person' }),
    ).resolves.toBeDefined();
  });

  it('allows more once the hour has passed', async () => {
    for (let i = 0; i < FEEDBACK_PER_HOUR; i++) {
      await service.submit('u1', { kind: 'other', message: `Message number ${i}` });
    }
    clock.advance(61 * 60 * 1000);
    await expect(
      service.submit('u1', { kind: 'other', message: 'Back again later' }),
    ).resolves.toBeDefined();
  });
});
