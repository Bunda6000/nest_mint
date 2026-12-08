import { installmentEndMonth, installmentPlan, MAX_INSTALLMENTS } from '@pennypeak/finance-engine';
import type { InstallmentDetails } from '@pennypeak/shared';
import { formatMoney } from '../../money';
import { getLanguage } from '../../i18n/language';
import type { MessageKey } from '../../i18n/messages';
import { translate } from '../../i18n/translate';
import { formatMonth } from '../spending/months';

/** "Contract 153,750 MKD · 50 installments, first 5,500 MKD". */
const tr = (key: MessageKey, params?: Record<string, string | number>) =>
  translate(getLanguage(), key, params);

export function describeInstallmentPlan(plan: InstallmentDetails): string {
  return tr('inst.plan', {
    total: formatMoney(plan.contractTotalMinor),
    count: plan.installmentCount,
    first: formatMoney(plan.firstInstallmentMinor),
  });
}

/** "Paid 28 of 50 · 65,225 MKD left · 22 installments left", or "Fully paid". */
export function describeInstallmentProgress(plan: InstallmentDetails): string {
  if (plan.installmentsLeft === 0 && plan.remainingMinor === 0) return tr('inst.fullyPaid');
  const left =
    plan.installmentsLeft === 1
      ? tr('inst.oneLeft')
      : tr('inst.manyLeft', { n: plan.installmentsLeft });
  return tr('inst.progress', {
    paid: plan.paidCount,
    count: plan.installmentCount,
    remaining: formatMoney(plan.remainingMinor),
    left,
  });
}

/**
 * What the plan would look like, for the form to show while it is typed: how many installments,
 * the smaller last one and the last month. `null` while the numbers do not make a plan yet.
 */
export function previewInstallmentPlan(
  contractTotalMinor: number,
  firstInstallmentMinor: number,
  regularInstallmentMinor: number,
  startMonth: string,
): string | null {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(startMonth)) return null;
  if (firstInstallmentMinor > contractTotalMinor) return null;
  try {
    const plan = installmentPlan(
      contractTotalMinor,
      firstInstallmentMinor,
      regularInstallmentMinor,
    );
    const count = plan.amounts.length;
    const last = plan.amounts[count - 1]!;
    const lastText =
      count > 1 && last !== regularInstallmentMinor
        ? tr('inst.lastOne', { amount: formatMoney(last) })
        : '';
    return tr('inst.preview', {
      count,
      last: lastText,
      month: formatMonth(installmentEndMonth(plan, startMonth)),
    });
  } catch (error) {
    if (error instanceof RangeError) return tr('inst.tooMany', { max: MAX_INSTALLMENTS });
    throw error;
  }
}
