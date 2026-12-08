import { installmentPlan, installmentProgress } from '@pennypeak/finance-engine';
import type { InstallmentDetails } from '@pennypeak/shared';

/**
 * The installment plan of an obligation with what was really paid so far (the amount of each paid
 * bill's expense, not what was expected). Shared by the database repository and the test fake so
 * both show the same numbers.
 */
export function installmentDetailsOf(
  contractTotalMinor: number,
  firstInstallmentMinor: number,
  regularInstallmentMinor: number,
  paidAmountsMinor: readonly number[],
): InstallmentDetails {
  const plan = installmentPlan(contractTotalMinor, firstInstallmentMinor, regularInstallmentMinor);
  const progress = installmentProgress(plan, paidAmountsMinor);
  return {
    contractTotalMinor,
    firstInstallmentMinor,
    installmentCount: plan.amounts.length,
    paidCount: paidAmountsMinor.length,
    paidMinor: paidAmountsMinor.reduce((sum, amount) => sum + amount, 0),
    remainingMinor: progress.remainingMinor,
    installmentsLeft: progress.installmentsLeft,
  };
}
