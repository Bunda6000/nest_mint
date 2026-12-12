import type { SavingsIdeaResponse } from '@pennypeak/shared';
import type { MessageKey } from '../../i18n/messages';
import { formatMoney } from '../../money';

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string;

interface Helpers {
  t: Translate;
  /** The language code, for writing decimals the local way. */
  language: string;
  /** A default category name in the current language. */
  category: (name: string) => string;
}

export interface IdeaText {
  title: string;
  why: string;
  method: string;
}

const count = (n: number, language: string) =>
  new Intl.NumberFormat(language, { maximumFractionDigits: 1 }).format(n);

/**
 * An idea's three texts in the person's language and currency, written from the numbers the server
 * sends. An idea without those numbers keeps the English text the server wrote.
 */
export function ideaText(idea: SavingsIdeaResponse, { t, language, category }: Helpers): IdeaText {
  const p = idea.params ?? {};
  const name = category(idea.categoryName);
  const fallback: IdeaText = { title: idea.title, why: idea.why, method: idea.method };
  const m = (minor: number) => formatMoney(minor);

  const bar = p.bar
    ? t(p.bar.estimated ? 'idea.bar.estimated' : 'idea.bar.income', {
        amount: m(p.bar.amountMinor),
        bar: m(p.bar.barMinor),
        pct: count(p.bar.percent, language),
      })
    : '';

  switch (idea.kind) {
    case 'trim': {
      if (
        p.cutMinor === undefined ||
        p.avgMinor === undefined ||
        p.months === undefined ||
        p.cutPercent === undefined
      ) {
        return fallback;
      }
      return {
        title: t('idea.trim.title', { cut: m(p.cutMinor), name }),
        why: t('idea.trim.why', {
          avg: m(p.avgMinor),
          name,
          months: t(p.months === 1 ? 'idea.months.one' : 'idea.months.other', { n: p.months }),
          bar,
        }),
        method: t('idea.trim.method', {
          share: count(p.cutPercent, language),
          avg: m(p.avgMinor),
          cut: m(p.cutMinor),
          year: m(p.cutMinor * 12),
        }),
      };
    }
    case 'rising': {
      if (
        p.avgMinor === undefined ||
        p.earlierAvgMinor === undefined ||
        p.riseMinor === undefined ||
        p.risePercent === undefined
      ) {
        return fallback;
      }
      return {
        title: t('idea.rising.title', { name, r: m(p.riseMinor) }),
        why: t('idea.rising.why', {
          name,
          earlier: m(p.earlierAvgMinor),
          recent: m(p.avgMinor),
          pct: p.risePercent,
          bar,
        }),
        method: t('idea.rising.method', {
          recent: m(p.avgMinor),
          earlier: m(p.earlierAvgMinor),
          r: m(p.riseMinor),
          year: m(p.riseMinor * 12),
        }),
      };
    }
    case 'unusual': {
      if (p.lastMinor === undefined || p.usualMinor === undefined || p.excessMinor === undefined) {
        return fallback;
      }
      return {
        title: t('idea.unusual.title', { name }),
        why: t('idea.unusual.why', { last: m(p.lastMinor), name, usual: m(p.usualMinor), bar }),
        method: t('idea.unusual.method', {
          last: m(p.lastMinor),
          usual: m(p.usualMinor),
          excess: m(p.excessMinor),
        }),
      };
    }
    case 'top': {
      if (
        p.avgMinor === undefined ||
        p.totalMinor === undefined ||
        p.sharePercent === undefined ||
        p.tenthMinor === undefined
      ) {
        return fallback;
      }
      return {
        title: t('idea.top.title', { name }),
        why: t('idea.top.why', { amount: m(p.avgMinor), pct: p.sharePercent }),
        method: t('idea.top.method', {
          amount: m(p.avgMinor),
          total: m(p.totalMinor),
          pct: p.sharePercent,
          tenth: m(p.tenthMinor),
        }),
      };
    }
    default:
      return fallback;
  }
}
