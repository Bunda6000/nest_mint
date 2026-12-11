import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { ErrorCode, type FeedbackData, type FeedbackResponse } from '@pennypeak/shared';
import { EMAIL_SENDER, type EmailSender } from '../auth/email-sender.js';
import { ApiException } from '../common/api.exception.js';
import { Clock } from '../common/clock.js';
import { FEEDBACK_REPOSITORY, type FeedbackRepository } from './feedback.repository.js';

/** Until the app has its own domain, feedback goes to the owner's mailbox. Change it with FEEDBACK_EMAIL_TO. */
export const DEFAULT_FEEDBACK_EMAIL = 'Filip.bundovski@outlook.com';

/** A person can send this many in an hour: plenty for real feedback, too few to flood a mailbox. */
export const FEEDBACK_PER_HOUR = 5;
const HOUR_MS = 60 * 60 * 1000;

const KIND_LABEL = { suggestion: 'Suggestion', bug: 'Bug report', other: 'Feedback' } as const;

/** Header values must stay on one line, and a subject has no use for more than a glance. */
const oneLine = (text: string, max: number) => {
  const flat = text.replace(/\s+/g, ' ').trim();
  return flat.length > max ? `${flat.slice(0, max - 1)}…` : flat;
};

/**
 * Saves feedback and emails it to the owner. The copy in the database is what counts: the email
 * sender never throws, so a failed delivery must not turn into an error for the person who wrote it.
 */
@Injectable()
export class FeedbackService {
  constructor(
    @Inject(FEEDBACK_REPOSITORY) private readonly repository: FeedbackRepository,
    @Inject(EMAIL_SENDER) private readonly email: EmailSender,
    private readonly clock: Clock,
  ) {}

  async submit(userId: string, data: FeedbackData): Promise<FeedbackResponse> {
    const now = this.clock.now();
    const recent = await this.repository.countSince(userId, new Date(now.getTime() - HOUR_MS));
    if (recent >= FEEDBACK_PER_HOUR) {
      throw new ApiException(
        HttpStatus.TOO_MANY_REQUESTS,
        ErrorCode.TooManyRequests,
        'You have sent a lot of feedback in the last hour. Please try again a little later.',
      );
    }

    const saved = await this.repository.save({
      userId,
      kind: data.kind,
      message: data.message,
      page: data.page || null,
    });

    const label = KIND_LABEL[data.kind];
    await this.email.send({
      to: process.env.FEEDBACK_EMAIL_TO?.trim() || DEFAULT_FEEDBACK_EMAIL,
      subject: `[PennyPeak] ${label}: ${oneLine(data.message, 60)}`,
      text: [
        `${label} from ${saved.userEmail}`,
        `Screen: ${data.page || 'not given'}`,
        `Sent: ${saved.createdAt.toISOString()}`,
        `Reply to the sender at ${saved.userEmail}.`,
        '',
        data.message,
      ].join('\n'),
    });

    return { id: saved.id };
  }
}
