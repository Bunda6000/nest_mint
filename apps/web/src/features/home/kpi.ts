import type { MessageKey } from '../../i18n/messages';
import { translate } from '../../i18n/translate';
import type { AmountChange } from '@pennypeak/finance-engine';
import { formatMoney } from '../../money';
import { currentLocale, getLanguage } from '../../i18n/language';

export type Tone = 'good' | 'bad' | 'neutral';

const tr = (key: MessageKey, params?: Record<string, string | number>) =>
  translate(getLanguage(), key, params);

/** What a change looks like on a card. */
export interface ChangeView {
  text: string;
  tone: Tone;
  direction: 'up' | 'down' | 'none';
}

const MINUS = '−';

function formatSigned(amount: number): string {
  const sign = amount > 0 ? '+' : MINUS;
  return `${sign}${formatMoney(Math.abs(amount))}`;
}

const percent = () =>
  new Intl.NumberFormat(currentLocale(), { style: 'percent', maximumFractionDigits: 1 });

/** 0.08 → "+8%", −0.177 → "−17.7%", a rounded 0 → "0%". */
export function formatRatio(ratio: number): string {
  const text = percent().format(Math.abs(ratio));
  if (text === '0%') return text;
  return `${ratio > 0 ? '+' : MINUS}${text}`;
}

/** Income and net doing better is good; spending more is bad; no change is neither. */
function toneOf(kpi: 'income' | 'expenses' | 'net', direction: 'up' | 'down' | 'none'): Tone {
  if (direction === 'none') return 'neutral';
  const goingUpIsGood = kpi !== 'expenses';
  return (direction === 'up') === goingUpIsGood ? 'good' : 'bad';
}

/** The change line of the income, expenses or net card. */
export function amountChangeView(
  kpi: 'income' | 'expenses' | 'net',
  change: AmountChange,
): ChangeView {
  if (change.amount === 0) return { text: tr('kpi.noChange'), tone: 'neutral', direction: 'none' };
  const direction = change.amount > 0 ? 'up' : 'down';
  const amount = formatSigned(change.amount);
  const text = change.ratio === null ? amount : `${amount} (${formatRatio(change.ratio)})`;
  return { text, tone: toneOf(kpi, direction), direction };
}

/** The change line of the savings rate card, in percentage points; "—" when there is no rate to compare. */
export function rateChangeView(change: number | null): ChangeView {
  if (change === null) return { text: '—', tone: 'neutral', direction: 'none' };
  const points = Math.abs(change * 100).toFixed(1);
  if (points === '0.0') return { text: tr('kpi.noChange'), tone: 'neutral', direction: 'none' };
  const direction = change > 0 ? 'up' : 'down';
  return {
    text: tr('kpi.pts', { sign: change > 0 ? '+' : MINUS, points }),
    tone: direction === 'up' ? 'good' : 'bad',
    direction,
  };
}
