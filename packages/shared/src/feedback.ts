import { z } from 'zod';

export const FEEDBACK_KINDS = ['suggestion', 'bug', 'other'] as const;
export type FeedbackKind = (typeof FEEDBACK_KINDS)[number];

export const FEEDBACK_MIN_LENGTH = 5;
export const FEEDBACK_MAX_LENGTH = 2000;

/** A person can attach a few pictures: enough to show a problem, few enough to fit one request. */
export const FEEDBACK_MAX_ATTACHMENTS = 3;
/** Largest picture, in bytes, after the app has shrunk it. Three of them still fit the host's request limit. */
export const FEEDBACK_ATTACHMENT_MAX_BYTES = 700_000;

/** One picture, always a JPEG (the app converts it, which also drops hidden location data), as base64. */
export const feedbackAttachmentSchema = z.object({
  data: z
    .string()
    .max(Math.ceil((FEEDBACK_ATTACHMENT_MAX_BYTES * 4) / 3) + 4)
    .regex(/^[A-Za-z0-9+/]+={0,2}$/),
});
export type FeedbackAttachmentData = z.infer<typeof feedbackAttachmentSchema>;

/** What the feedback form sends: what kind it is, the words, and the screen it was written on. */
export const feedbackSchema = z.object({
  kind: z.enum(FEEDBACK_KINDS),
  message: z.string().trim().min(FEEDBACK_MIN_LENGTH).max(FEEDBACK_MAX_LENGTH),
  /** The screen the person was on, so a bug report says where it happened. */
  page: z.string().trim().max(200).optional(),
  /** Screenshots or photos that show the problem. */
  attachments: z.array(feedbackAttachmentSchema).max(FEEDBACK_MAX_ATTACHMENTS).optional(),
});
export type FeedbackData = z.infer<typeof feedbackSchema>;

export interface FeedbackResponse {
  id: string;
}
