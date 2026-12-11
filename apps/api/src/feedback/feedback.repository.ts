import type { FeedbackKind } from '@pennypeak/shared';

export const FEEDBACK_REPOSITORY = Symbol('FEEDBACK_REPOSITORY');

export interface NewFeedback {
  userId: string;
  kind: FeedbackKind;
  message: string;
  page: string | null;
}

export interface SavedFeedback {
  id: string;
  createdAt: Date;
  /** The sender's account address, so the owner can reply. */
  userEmail: string;
}

export interface FeedbackRepository {
  save(feedback: NewFeedback): Promise<SavedFeedback>;
  /** How many pieces of feedback this user sent since the given moment. */
  countSince(userId: string, since: Date): Promise<number>;
}
