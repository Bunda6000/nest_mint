import type { BudgetCellResponse, BudgetGridResponse } from '@nestmint/shared';
import { formatRate } from '../../format';
import { useT } from '../../i18n/translate';
import { shortMonth } from '../spending/months';
import { gridAmount, isOverPlan } from './gridFormat';

interface GridTableProps {
  grid: BudgetGridResponse;
}

const head = 'px-2 py-2 text-right text-xs font-medium text-gray-500';
const num = 'px-2 py-1.5 text-right tabular-nums';
const label = 'sticky left-0 z-10 bg-white px-2 py-1.5 text-left font-medium';
const yearColumn = 'border-l border-gray-200 font-medium';

/** A group's month: what was spent, and underneath what was planned when something was. */
function Spending({ cell }: { cell: BudgetCellResponse }) {
  const { t } = useT();
  const over = isOverPlan(cell);
  return (
    <>
      <span className={over ? 'font-medium text-red-700' : undefined}>
        {gridAmount(cell.actualMinor)}
        {over && <span className="sr-only">{t('grid.overPlan')}</span>}
      </span>
      {cell.plannedMinor !== null && (
        <span className="block text-xs text-gray-500">
          {t('grid.plan', { amount: gridAmount(cell.plannedMinor) })}
        </span>
      )}
    </>
  );
}

/** The Буџет sheet: income, a row per group, the expense total, net and savings rate, by month. */
export function GridTable({ grid }: GridTableProps) {
  const { t } = useT();
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200">
      <table className="min-w-[56rem] border-collapse text-sm">
        <caption className="sr-only">{t('grid.caption', { year: String(grid.year) })}</caption>
        <thead>
          <tr className="border-b border-gray-200">
            <th scope="col" className="sticky left-0 z-10 bg-white px-2 py-2 text-left text-xs">
              <span className="sr-only">{t('grid.group')}</span>
            </th>
            {grid.months.map((month) => (
              <th key={month} scope="col" className={head}>
                {shortMonth(month)}
              </th>
            ))}
            <th scope="col" className={`${head} ${yearColumn}`}>
              {t('grid.year')}
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          <tr className="bg-emerald-50/50">
            <th scope="row" className={`${label} bg-emerald-50`}>
              {t('grid.income')}
            </th>
            {grid.incomeMinor.map((value, i) => (
              <td key={grid.months[i]} className={num}>
                {gridAmount(value)}
              </td>
            ))}
            <td className={`${num} ${yearColumn}`}>{gridAmount(grid.incomeTotalMinor)}</td>
          </tr>
          {grid.groups.map((group) => (
            <tr key={group.groupId}>
              <th scope="row" className={label}>
                {group.groupName}
              </th>
              {group.months.map((cell, i) => (
                <td key={grid.months[i]} className={num}>
                  <Spending cell={cell} />
                </td>
              ))}
              <td className={`${num} ${yearColumn}`}>
                <Spending cell={group.total} />
              </td>
            </tr>
          ))}
          <tr className="border-t-2 border-gray-300 font-medium">
            <th scope="row" className={label}>
              {t('grid.expenses')}
            </th>
            {grid.expenses.map((cell, i) => (
              <td key={grid.months[i]} className={num}>
                {gridAmount(cell.actualMinor)}
              </td>
            ))}
            <td className={`${num} ${yearColumn}`}>{gridAmount(grid.expensesTotal.actualMinor)}</td>
          </tr>
          <tr className="font-medium">
            <th scope="row" className={label}>
              {t('grid.net')}
            </th>
            {grid.netMinor.map((value, i) => (
              <td key={grid.months[i]} className={`${num} ${value < 0 ? 'text-red-700' : ''}`}>
                {gridAmount(value)}
              </td>
            ))}
            <td className={`${num} ${yearColumn} ${grid.netTotalMinor < 0 ? 'text-red-700' : ''}`}>
              {gridAmount(grid.netTotalMinor)}
            </td>
          </tr>
          <tr className="text-gray-600">
            <th scope="row" className={label}>
              {t('grid.savingsRate')}
            </th>
            {grid.savingsRate.map((value, i) => (
              <td key={grid.months[i]} className={num}>
                {formatRate(value)}
              </td>
            ))}
            <td className={`${num} ${yearColumn}`}>{formatRate(grid.savingsRateTotal)}</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}
