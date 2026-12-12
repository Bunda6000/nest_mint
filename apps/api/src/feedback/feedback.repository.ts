import type { FeedbackKind } from '@pennypeak/shared';

export const FEEDBACK_REPOSITORY = Symbol('FEEDBACK_REPOSITORY');

export interface NewFeedback {
  userId: string;
  kind: FeedbackKind;
  message: string;
  page: string | null;
  /** JPEG pictures, already checked. */
  attachments: Buffer[];
}

export interface SavedFeedback {
  id: string;
  createdAt: Date;
  /** The sender's account address, so the owner can reply. */
  userEmail: string;
  /** One unguessable token per picture, in the order they were sent. */
  attachmentTokens: string[];
}

export interface FeedbackRepository {
  save(feedback: NewFeedback): Promise<SavedFeedback>;
  /** How many pieces of feedback this user sent since the given moment. */
  /** The picture behind an emailed link, or null when the token is unknown. */
  findAttachment(token: string): Promise<Buffer | null>;
  countSince(userId: string, since: Date): Promise<number>;
}
