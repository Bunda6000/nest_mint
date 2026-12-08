import {
  balanceAtStartOfMonth,
  type LoanDefinition,
  loanTermsInMonth,
  monthAfter,
} from '@pennypeak/finance-engine';
import type {
  ExtraPaymentEffect,
  ExtraPaymentResponse,
  LoanDetails,
  LoanType,
  ObligationResponse,
  RateChangeResponse,
} from '@pennypeak/shared';
import { formatMoney } from '../../money';
import type { MessageKey } from '../../i18n/messages';
import { getLanguage } from '../../i18n/language';
import { translate } from '../../i18n/translate';

const tr = (key: MessageKey, params?: Record<string, string | number>) =>
  translate(getLanguage(), key, params);

const LOAN_TYPE_KEYS: Record<LoanType, MessageKey> = {
  housing: 'loan.housing',
  consumer: 'loan.consumer',
  other: 'loan.other',
};

/** A loan type's name in the language in use. */
export const loanTypeLabel = (type: LoanType): string => tr(LOAN_TYPE_KEYS[type]);

export type ParsedRate =
  | { status: 'empty' }
  | { status: 'invalid'; message: string }
  | { status: 'ok'; basisPoints: number };

/**
 * Reads a yearly rate typed in percent ("4.5", "4,5", "6") as basis points (450, 450, 600).
 * Either a dot or a comma may be the decimal mark, since a rate has no thousands. More than two
 * decimals is refused rather than rounded, so what is saved is what was typed.
 */
export function parseRatePercent(text: string): ParsedRate {
  const cleaned = text.trim().replace(/\s/g, '').replace('%', '').replace(',', '.');
  if (cleaned === '') return { status: 'empty' };
  const match = /^(\d{1,3})(?:\.(\d{0,2}))?$/.exec(cleaned);
  if (!match) {
    return /^\d+\.\d{3,}$/.test(cleaned)
      ? { status: 'invalid', message: tr('loan.rateTwoDecimals') }
      : { status: 'invalid', message: tr('loan.rateEnter') };
  }
  const basisPoints = Number(match[1]) * 100 + Number((match[2] ?? '').padEnd(2, '0'));
  if (basisPoints > 10_000) return { status: 'invalid', message: tr('loan.rateMax') };
  return { status: 'ok', basisPoints };
}

/** 450 → "4.5 %", 600 → "6 %", 0 → "0 %", 375 → "3.75 %". */
export function formatRateBp(basisPoints: number): string {
  return `${Number((basisPoints / 100).toFixed(2))} %`;
}

/** The line under a loan's name: its type, what was borrowed and at what rate. */
export function describeLoan(loan: LoanDetails): string {
  return tr('loan.describe', {
    type: loanTypeLabel(loan.loanType),
    principal: formatMoney(loan.principalMinor),
    rate: formatRateBp(loan.annualRateBp),
  });
}

/** The loan's rate and payment in force in a month: the latest rate change that has started. */
export function currentLoanTerms(
  obligation: Pick<ObligationResponse, 'expectedAmountMinor' | 'loan'>,
  month: string,
): { annualRateBp: number; monthlyPaymentMinor: number } {
  const loan = obligation.loan;
  const initial = {
    annualRateBp: loan?.annualRateBp ?? 0,
    monthlyPaymentMinor: obligation.expectedAmountMinor,
  };
  return loanTermsInMonth(initial, loan?.rateChanges ?? [], month);
}

/** "From 2026-10: 7 %, 16,000 MKD a month". */
export function describeRateChange(change: RateChangeResponse): string {
  return tr('loan.rateChange', {
    month: change.effectiveMonth,
    rate: formatRateBp(change.annualRateBp),
    payment: formatMoney(change.monthlyPaymentMinor),
  });
}

/** The loan as the finance engine wants it; `null` for a bill. */
export function loanDefinitionOf(
  obligation: Pick<ObligationResponse, 'expectedAmountMinor' | 'loan' | 'startMonth' | 'endMonth'>,
): LoanDefinition | null {
  const { loan, endMonth } = obligation;
  if (!loan || !endMonth) return null;
  return {
    principalMinor: loan.principalMinor,
    startMonth: obligation.startMonth,
    endMonth,
    initial: {
      annualRateBp: loan.annualRateBp,
      monthlyPaymentMinor: obligation.expectedAmountMinor,
    },
    changes: loan.rateChanges,
    extras: loan.extraPayments.map((e) => ({
      month: e.paidOn.slice(0, 7),
      amountMinor: e.amountMinor,
    })),
  };
}

/** The day the loan was paid off, or `null`. */
export function payoffDay(loan: LoanDetails): string | null {
  return loan.extraPayments.find((e) => e.kind === 'payoff')?.paidOn ?? null;
}

/**
 * An estimate of what is still owed after this month's payment, worked out from the loan's own
 * figures. The bank's statement is the real number. `null` when the loan is paid off or over.
 */
export function estimateStillOwed(
  obligation: Pick<ObligationResponse, 'expectedAmountMinor' | 'loan' | 'startMonth' | 'endMonth'>,
  thisMonth: string,
): number | null {
  const definition = loanDefinitionOf(obligation);
  if (!definition || !obligation.loan || payoffDay(obligation.loan)) return null;
  const owed = balanceAtStartOfMonth(definition, monthAfter(thisMonth));
  return owed > 0 ? owed : null;
}

/** "Extra 20,000 MKD on 2026-05-10" / "Paid off on 2026-11-05 with 20,000 MKD". */
export function describeExtraPayment(payment: ExtraPaymentResponse): string {
  return payment.kind === 'payoff'
    ? tr('loan.payoffOn', { day: payment.paidOn, amount: formatMoney(payment.amountMinor) })
    : tr('loan.extraOn', { amount: formatMoney(payment.amountMinor), day: payment.paidOn });
}

const EXTRA_EFFECT_KEYS: Record<ExtraPaymentEffect, MessageKey> = {
  shorten: 'loan.effectShorten',
  lower_payment: 'loan.effectLower',
  none: 'loan.effectNone',
};

/** What an extra payment does, in the language in use. */
export const extraEffectLabel = (effect: ExtraPaymentEffect): string =>
  tr(EXTRA_EFFECT_KEYS[effect]);
