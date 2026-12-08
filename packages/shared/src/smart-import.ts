import { z } from 'zod';
import {
  amountMinorSchema,
  isoDateSchema,
  MAX_NOTE_LENGTH,
  TRANSACTION_KINDS,
} from './transactions.js';

/** What a learned rule says about a merchant: which category its expenses go to, or "this is income". */
export const MERCHANT_RULE_TYPES = ['expense', 'income'] as const;
export type MerchantRuleType = (typeof MERCHANT_RULE_TYPES)[number];

export const MAX_RULE_KEY_LENGTH = 80;
export const MAX_COMMIT_EXPENSES = 1000;
export const MAX_COMMIT_INCOMES = 500;
export const MAX_COMMIT_RULES = 1000;

export interface MerchantRuleResponse {
  /** The merchant as the app recognises it: lower case, digits and long numbers removed. */
  key: string;
  type: MerchantRuleType;
  /** Expense rules only. */
  categoryId: string | null;
  /** How many times the user confirmed it. */
  hits: number;
}

export interface MerchantRulesResponse {
  rules: MerchantRuleResponse[];
}

const noteSchema = z.string().trim().max(MAX_NOTE_LENGTH).optional();

export const commitImportSchema = z.object({
  expenses: z
    .array(
      z.object({
        categoryId: z.uuid('Choose a category'),
        amountMinor: amountMinorSchema,
        occurredOn: isoDateSchema,
        note: noteSchema,
        kind: z.enum(TRANSACTION_KINDS).optional(),
      }),
    )
    .max(MAX_COMMIT_EXPENSES)
    .default([]),
  incomes: z
    .array(
      z.object({
        name: z.string().trim().min(1, 'Enter a name').max(60),
        amountMinor: amountMinorSchema,
        receivedOn: isoDateSchema,
      }),
    )
    .max(MAX_COMMIT_INCOMES)
    .default([]),
  /** What the user decided, so the next import needs fewer questions. */
  rules: z
    .array(
      z.object({
        key: z.string().trim().min(2).max(MAX_RULE_KEY_LENGTH),
        type: z.enum(MERCHANT_RULE_TYPES),
        categoryId: z.uuid().nullable().optional(),
      }),
    )
    .max(MAX_COMMIT_RULES)
    .default([]),
});

export type CommitImportInput = z.input<typeof commitImportSchema>;
export type CommitImportData = z.output<typeof commitImportSchema>;

export interface CommitImportResponse {
  expensesAdded: number;
  incomesAdded: number;
  /** Entries that were already saved (same day, amount and note) and so were not added again. */
  skipped: number;
  rulesSaved: number;
}
