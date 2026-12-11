import {
  installmentAmountInMonth,
  installmentPlan,
  type LoanDefinition,
  loanTermsInMonth,
} from '@pennypeak/finance-engine';
import type { ObligationResponse } from '@pennypeak/shared';

/**
 * What an obligation expects to cost in a month. A bill: always its usual amount. An installment
 * plan: that month's installment (the first, the regular ones, the smaller last one). A loan: the
 * monthly payment of the terms in force that month, so a rate change reaches only the months from
 * its effective month on.
 */
export function expectedAmountInMonth(
  obligation: Pick<
    ObligationResponse,
    'expectedAmountMinor' | 'loan' | 'installment' | 'startMonth'
  >,
  month: string,
): number {
  if (obligation.installment) {
    const plan = installmentPlan(
      obligation.installment.contractTotalMinor,
      obligation.installment.firstInstallmentMinor,
      obligation.expectedAmountMinor,
    );
    return (
      installmentAmountInMonth(plan, obligation.startMonth, month) ?? obligation.expectedAmountMinor
    );
  }
  if (!obligation.loan) return obligation.expectedAmountMinor;
  return loanTermsInMonth(
    {
      annualRateBp: obligation.loan.annualRateBp,
      monthlyPaymentMinor: obligation.expectedAmountMinor,
    },
    obligation.loan.rateChanges,
    month,
  ).monthlyPaymentMinor;
}

/** The loan as the finance engine wants it. `null` for a plain bill or a loan without a last month. */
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
