import type { HistoryMonthResponse } from '@nestmint/shared';
import { useT } from '../../i18n/translate';
import { formatMonth } from '../spending/months';
import type { Currency } from '../home/currency';
import { formatAmount } from '../home/kpi';
import { groupedBars } from './geometry';
import { centersOf, MonthLabels } from './MonthLabels';

const WIDTH = 360;
const BARS_HEIGHT = 110;

interface Props {
  months: readonly HistoryMonthResponse[];
  currency: Currency;
  /** The last month shown, "YYYY-MM"; euro amounts use that month's rate. */
  month: string;
}

/** Income and expenses side by side for each of the last months. */
export function IncomeExpensesChart({ months, currency, month }: Props) {
  const { t } = useT();
  const bars = groupedBars(
    months.map((m) => [m.incomeMkd, m.expensesMkd] as const),
    { width: WIDTH, height: BARS_HEIGHT },
  );
  return (
    <div>
      <svg
        viewBox={`0 0 ${WIDTH} ${BARS_HEIGHT + 18}`}
        role="img"
        aria-label={t('ch.ieAria', { n: months.length, month: formatMonth(month) })}
        className="w-full"
      >
        {bars.map((pair, i) => (
          <g key={months[i]!.month}>
            <rect {...pair.a} fill="#0F5F46" />
            <rect {...pair.b} fill="#F6C453" />
          </g>
        ))}
        <MonthLabels
          months={months.map((m) => m.month)}
          centers={centersOf(bars)}
          y={BARS_HEIGHT + 13}
        />
      </svg>
      <p className="mt-1 flex gap-4 text-xs text-gray-600">
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-2 bg-emerald-700" />
          {t('ch.income')}
        </span>
        <span>
          <span aria-hidden="true" className="mr-1 inline-block h-2 w-2 bg-amber-300" />
          {t('ch.expenses')}
        </span>
      </p>
      <table className="sr-only">
        <caption>{t('ch.ieCaption')}</caption>
        <thead>
          <tr>
            <th>{t('ch.month')}</th>
            <th>{t('ch.income')}</th>
            <th>{t('ch.expenses')}</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.month}>
              <td>{formatMonth(m.month)}</td>
              <td>{formatAmount(m.incomeMkd, currency, month)}</td>
              <td>{formatAmount(m.expensesMkd, currency, month)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
