import { z } from 'zod';
import type { TransactionResponse } from './transactions.js';

/** How many months the history chart covers, ending at the month asked for. */
export const HISTORY_MONTHS = 12;

/** How many of the biggest transactions the breakdown lists. */
export const TOP_EXPENSES = 5;

/** What was spent in one category in a month. */
export interface CategoryTotalResponse {
  categoryId: string;
  categoryName: string;
  groupId: string;
  groupName: string;
  /** In hundredths, above 0. */
  amountMinor: number;
}

/** Where one month's spending went: by category, and the biggest single transactions. */
export interface MonthBreakdownResponse {
  /** "YYYY-MM". */
  month: string;
  /** Biggest first. Cash withdrawals count, as in the month's expenses total. */
  categories: CategoryTotalResponse[];
  /** The biggest transactions of the month, biggest first (at most TOP_EXPENSES). */
  top: TransactionResponse[];
}

export interface HistoryMonthResponse {
  /** "YYYY-MM". */
  month: string;
  incomeMinor: number;
  expensesMinor: number;
  netMinor: number;
  /** Net of this and every earlier month in the window; starts from 0 at its first month. */
  cumulativeNetMinor: number;
  /** Net ÷ income as a fraction; null when there was no income. */
  savingsRate: number | null;
}

/** The HISTORY_MONTHS months ending at `month`, oldest first. */
export interface HistoryResponse {
  months: HistoryMonthResponse[];
}

export type SavingsIdeaKind = 'trim' | 'rising' | 'unusual' | 'top';

/** One suggestion from the rules in the finance engine, always with the numbers behind it (NM-70). */
/** The numbers behind an idea's wording (see the finance engine), so the app can write it in the person's language. */
export interface SavingsIdeaParams {
  cutMinor?: number;
  avgMinor?: number;
  months?: number;
  cutPercent?: number;
  earlierAvgMinor?: number;
  riseMinor?: number;
  risePercent?: number;
  lastMinor?: number;
  usualMinor?: number;
  excessMinor?: number;
  totalMinor?: number;
  sharePercent?: number;
  tenthMinor?: number;
  bar?: { amountMinor: number; barMinor: number; percent: number; estimated: boolean };
}

export interface SavingsIdeaResponse {
  id: string;
  kind: SavingsIdeaKind;
  categoryId: string;
  categoryName: string;
  title: string;
  /** Why it was raised. */
  why: string;
  /** How the saving was worked out. */
  method: string;
  /** The numbers behind the three texts above; the app writes them again in the user's language. */
  params: SavingsIdeaParams;
  /** Per month, 0 for information only. */
  monthlyImpactMinor: number;
  yearlyImpactMinor: number;
}

/** How many savings ideas the coach shows. */
export const IDEA_LEVELS = ['fewer', 'balanced', 'more'] as const;
export type IdeaLevel = (typeof IDEA_LEVELS)[number];

/** The coach's idea settings: how many ideas, and the categories it never suggests cuts in. */
export const ideaSettingsSchema = z.object({
  level: z.enum(IDEA_LEVELS),
  excludedCategoryIds: z.array(z.uuid()).max(200),
});
export type IdeaSettingsData = z.infer<typeof ideaSettingsSchema>;
export type IdeaSettingsResponse = IdeaSettingsData;

export interface SavingsIdeasResponse {
  /** The level the ideas below were worked out at. */
  level: IdeaLevel;
  /** How many ideas each level would show right now, so the choice can be made with the effect in view. */
  counts: Record<IdeaLevel, number>;
  /** What a category must cost per month, at each level, before the coach suggests trimming it (hundredths). */
  trimStartMinor: Record<IdeaLevel, number>;
  /** The complete months the rules looked at, oldest first. */
  months: string[];
  ideas: SavingsIdeaResponse[];
  /** Sum of the monthly impact of all ideas. */
  totalMonthlyMinor: number;
  totalYearlyMinor: number;
}
