import { useT } from '../../i18n/translate';
import type { ChangeView, Tone } from './kpi';

const toneClass: Record<Tone, string> = {
  good: 'text-emerald-700',
  bad: 'text-red-700',
  neutral: 'text-gray-600',
};

interface KpiCardProps {
  label: string;
  value: string;
  /** Left out when there is nothing to compare with. */
  change?: ChangeView;
}

/** One number of the dashboard with, when known, how it moved since the month before. */
export function KpiCard({ label, value, change }: KpiCardProps) {
  const { t } = useT();
  return (
    <div
      role="group"
      aria-label={label}
      className="rounded-2xl border border-gray-200 bg-white shadow-sm p-4"
    >
      <p className="text-sm text-gray-600">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
      {change && (
        <p
          data-testid="change"
          data-tone={change.tone}
          className={`text-sm ${toneClass[change.tone]}`}
        >
          {change.direction !== 'none' && (
            <span aria-hidden="true">{change.direction === 'up' ? '▲' : '▼'} </span>
          )}
          <span className="sr-only">
            {change.direction === 'up'
              ? t('kpi.up')
              : change.direction === 'down'
                ? t('kpi.down')
                : ''}
          </span>
          {change.text}
        </p>
      )}
    </div>
  );
}
