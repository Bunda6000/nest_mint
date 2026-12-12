import { z } from 'zod';

export const coachQuestionSchema = z.object({
  question: z.string().trim().min(2).max(500),
});
export type CoachQuestionData = z.infer<typeof coachQuestionSchema>;

/** One piece of data the answer is built on, so the user can see where it came from (NM-80). */
export interface CoachFactResponse {
  /** Which engine tool produced it. */
  source: 'health_score' | 'savings_ideas' | 'goals';
  text: string;
}

/** The coach always explains: what it says, why, and the numbers behind it. */
export interface CoachAnswerResponse {
  answer: string;
  why: string;
  facts: CoachFactResponse[];
  /** Which provider wrote the answer: "rules" today, an LLM later. */
  provider: string;
}

/** What the proactive coach note says, as numbers only: the screen writes the words in the person's language and currency. */
export interface CoachNoteResponse {
  /** "YYYY-MM". */
  month: string;
  status: 'under' | 'on_track' | 'over';
  plannedMinor: number;
  spentMinor: number;
  expectedMinor: number;
  /** expected − spent: positive when under pace. */
  gapMinor: number;
  monthSharePercent: number;
  projectedMinor: number;
  /** planned − projected: positive means money left over at this pace. */
  projectedLeftMinor: number;
  daysElapsed: number;
  goal: {
    goalId: string;
    name: string;
    savedMinor: number;
    targetMinor: number;
    remainingMinor: number;
    paceMinor: number;
    /** The amount to put aside. */
    amountMinor: number;
    completionBefore: string | null;
    completionAfter: string;
    monthsBefore: number | null;
    monthsAfter: number;
    monthsSooner: number | null;
  } | null;
}

/** `note` is null while there is no plan for the month or too few days have passed. */
export interface CoachNoteEnvelope {
  note: CoachNoteResponse | null;
}
