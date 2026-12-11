import { z } from 'zod';

export const FEEDBACK_KINDS = ['suggestion', 'bug', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_MIN_LENGTH = 5;
export const FEEDBACK_MAX_LENGTH = 2000;

/** What the feedback form sends: what kind it is, the words, and the screen it was written on. */
export const feedbackSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  message: z.string().trim().min(FEEDBACK_MIN_LENGTH).max(FEEDBACK_MAX_LENGTH),
  /** The screen the person was on, so a bug report says where it happened. */
  page: z.string().trim().max(200).optional(),
});
export type FeedbackData = z.infer<typeof feedbackSchema>;

export interface FeedbackResponse {
  id: string;
}
