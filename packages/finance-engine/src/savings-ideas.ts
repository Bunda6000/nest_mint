import { formatMinor, type Money } from './money.js';

export type IdeaKind = 'trim' | 'rising' | 'unusual' | 'top';

export interface CategorySpend {
  categoryId: string;
  categoryName: string;
  amountMinor: Money;
}

/**
 * The numbers behind an idea's wording, so the app can write the sentences in the person's own
 * language and currency. All amounts are in hundredths. Which fields are set depends on `kind`.
 */
export interface IdeaParams {
  /** trim: the suggested cut per month. */
  cutMinor?: number;
  /** trim, top: the recent monthly average of the category. */
  avgMinor?: number;
  /** trim: how many complete months the average covers. */
  months?: number;
  /** trim: the cut as a percentage of the average (15). */
  cutPercent?: number;
  /** rising: the level before, and how much it went up (amount and percent). */
  earlierAvgMinor?: number;
  riseMinor?: number;
  risePercent?: number;
  /** unusual: last month, the usual level, and the difference. */
  lastMinor?: number;
  usualMinor?: number;
  excessMinor?: number;
  /** top: all spending per month, the category's share of it (percent), and a 10% cut in money. */
  totalMinor?: number;
  sharePercent?: number;
  tenthMinor?: number;
  /** Why the idea cleared its bar: the amount, the bar, the bar as a percent of income. */
  bar?: { amountMinor: number; barMinor: number; percent: number; estimated: boolean };
}

export interface SavingsIdea {
  /** Stable per kind and category, so the screen can key on it. */
  id: string;
  kind: IdeaKind;
  categoryId: string;
  categoryName: string;
  /** What was noticed and what to do. */
  title: string;
  /** Why it was raised, with the numbers. */
  why: string;
  /** How the saving was worked out. */
  method: string;
  /** The numbers behind the three texts above, for writing them in another language. */
  params: IdeaParams;
  /** What it would save per month if followed; 0 for information only. */
  monthlyImpactMinor: Money;
  yearlyImpactMinor: Money;
}

/** Categories where a small cut costs little comfort. Matched by the default names. */
export const DISCRETIONARY = [
  'Restaurants',
  'Entertainment',
  'Shopping',
  'Subscriptions',
  'Travel',
];
/** A cut of this share of the usual monthly spending is suggested for them. */
export const TRIM_SHARE = 0.15;
/** A category is "rising" when it is this much above its earlier level… */
export const RISING_FACTOR = 1.2;
/** A month is "unusual" for a category when it is this many times its usual… */
export const UNUSUAL_FACTOR = 1.5;

/** How many ideas the person wants to see. It moves all three bars below together. */
export const IDEA_LEVELS = ['fewer', 'balanced', 'more'] as const;
export type IdeaLevel = (typeof IDEA_LEVELS)[number];
export const DEFAULT_IDEA_LEVEL: IdeaLevel = 'balanced';

/**
 * The bars an idea must clear, as a share of monthly income, so they mean the same in any
 * currency: `trim` is the least a category must cost a month to be worth trimming, `rise` how much
 * a rising category must have gone up, `excess` how far above usual an unusual month must be.
 */
export const IDEA_BARS: Record<IdeaLevel, { trim: number; rise: number; excess: number }> = {
  fewer: { trim: 0.04, rise: 0.015, excess: 0.025 },
  balanced: { trim: 0.025, rise: 0.01, excess: 0.015 },
  more: { trim: 0.015, rise: 0.006, excess: 0.01 },
};

/** With no income recorded, spending stands in for it: income is taken to be spending ÷ 0.625. */
export const SPENDING_TO_INCOME = 1.6;

export interface IdeaOptions {
  level?: IdeaLevel;
  /** What comes in per month, in hundredths. Without it the bars are worked out from spending. */
  monthlyIncomeMinor?: number;
  /** Categories the person never wants a suggestion about. */
  excludedCategoryIds?: readonly string[];
}

/** What the bars come to in money, for a reference amount (income, or spending × 1.6). */
export function ideaBars(level: IdeaLevel, referenceMinor: number) {
  const share = IDEA_BARS[level];
  return {
    trimMinor: Math.round(referenceMinor * share.trim),
    riseMinor: Math.round(referenceMinor * share.rise),
    excessMinor: Math.round(referenceMinor * share.excess),
  };
}

/**
 * The amount the bars are a share of: monthly income, or when none is recorded the recent monthly
 * spending × SPENDING_TO_INCOME.
 */
export function ideaReference(
  months: readonly string[],
  byMonth: Readonly<Record<string, readonly CategorySpend[]>>,
  monthlyIncomeMinor: number,
): number {
  if (monthlyIncomeMinor > 0) return monthlyIncomeMinor;
  const recent = months.slice(-RECENT);
  if (recent.length === 0) return 0;
  const total = recent.reduce(
    (t, month) => t + (byMonth[month] ?? []).reduce((sum, row) => sum + row.amountMinor, 0),
    0,
  );
  return (total / recent.length) * SPENDING_TO_INCOME;
}

const percent = (share: number) => `${Math.round(share * 1000) / 10}%`;

export const MAX_IDEAS = 6;
const RECENT = 3;

const money = (n: number) => formatMinor(Math.round(n));
const avg = (values: number[]) =>
  values.length === 0 ? 0 : values.reduce((t, v) => t + v, 0) / values.length;

/**
 * Plain, explainable rules over past spending (NM-70). `months` are complete months, oldest first;
 * `byMonth[month]` is what was spent per category in it. Every idea carries the numbers it used.
 */
export function savingsIdeas(
  months: readonly string[],
  byMonth: Readonly<Record<string, readonly CategorySpend[]>>,
  options: IdeaOptions = {},
): SavingsIdea[] {
  if (months.length === 0) return [];
  const level = options.level ?? DEFAULT_IDEA_LEVEL;
  const excluded = new Set(options.excludedCategoryIds ?? []);
  const recentMonths = months.slice(-RECENT);
  const earlierMonths = months.slice(0, -RECENT);
  const latest = months.at(-1)!;
  const before = months.slice(0, -1);

  const names = new Map<string, string>();
  const perCategory = new Map<string, Map<string, number>>();
  for (const month of months) {
    for (const row of byMonth[month] ?? []) {
      names.set(row.categoryId, row.categoryName);
      const m = perCategory.get(row.categoryId) ?? new Map<string, number>();
      m.set(month, (m.get(month) ?? 0) + row.amountMinor);
      perCategory.set(row.categoryId, m);
    }
  }
  const series = (id: string, list: readonly string[]) =>
    list.map((m) => perCategory.get(id)?.get(m) ?? 0);

  const ideas: SavingsIdea[] = [];
  const recentTotal = [...perCategory.keys()].reduce(
    (t, id) => t + avg(series(id, recentMonths)),
    0,
  );
  const income = options.monthlyIncomeMinor ?? 0;
  const usesIncome = income > 0;
  const bars = ideaBars(level, ideaReference(months, byMonth, income));
  const basis = usesIncome ? 'your income' : 'your income, estimated from your spending';
  const share = IDEA_BARS[level];
  // The reason an idea cleared its bar, so no suggestion is a black box.
  const barNote = (amount: number, bar: number, barShare: number) =>
    `Raised because ${money(amount)} is above ${money(bar)}, ${percent(barShare)} of ${basis}.`;
  const barParams = (amount: number, bar: number, barShare: number) => ({
    amountMinor: Math.round(amount),
    barMinor: Math.round(bar),
    percent: Math.round(barShare * 1000) / 10,
    estimated: !usesIncome,
  });

  for (const [id, name] of names) {
    if (excluded.has(id)) continue;
    const recentAvg = avg(series(id, recentMonths));
    const base = { categoryId: id, categoryName: name };

    if (DISCRETIONARY.includes(name) && recentAvg >= bars.trimMinor) {
      const cut = Math.round(recentAvg * TRIM_SHARE);
      ideas.push({
        ...base,
        id: `trim:${id}`,
        kind: 'trim',
        title: `Spend ${money(cut)} less a month on ${name}`,
        why: `You spend about ${money(recentAvg)} a month on ${name} (average of ${recentMonths.length} month${recentMonths.length === 1 ? '' : 's'}). It is a category where a small cut is easy to live with. ${barNote(recentAvg, bars.trimMinor, share.trim)}`,
        method: `${TRIM_SHARE * 100}% of ${money(recentAvg)} = ${money(cut)} a month; × 12 = ${money(cut * 12)} a year.`,
        params: {
          cutMinor: cut,
          avgMinor: Math.round(recentAvg),
          months: recentMonths.length,
          cutPercent: TRIM_SHARE * 100,
          bar: barParams(recentAvg, bars.trimMinor, share.trim),
        },
        monthlyImpactMinor: cut,
        yearlyImpactMinor: cut * 12,
      });
    }

    if (earlierMonths.length > 0) {
      const earlierAvg = avg(series(id, earlierMonths));
      const rise = recentAvg - earlierAvg;
      if (earlierAvg > 0 && recentAvg >= earlierAvg * RISING_FACTOR && rise >= bars.riseMinor) {
        const r = Math.round(rise);
        ideas.push({
          ...base,
          id: `rising:${id}`,
          kind: 'rising',
          title: `${name} is rising: back to the old level saves ${money(r)} a month`,
          why: `${name} went from about ${money(earlierAvg)} a month to ${money(recentAvg)} (+${Math.round((rise / earlierAvg) * 100)}%). ${barNote(rise, bars.riseMinor, share.rise)}`,
          method: `${money(recentAvg)} − ${money(earlierAvg)} = ${money(r)} a month; × 12 = ${money(r * 12)} a year.`,
          params: {
            avgMinor: Math.round(recentAvg),
            earlierAvgMinor: Math.round(earlierAvg),
            riseMinor: r,
            risePercent: Math.round((rise / earlierAvg) * 100),
            bar: barParams(rise, bars.riseMinor, share.rise),
          },
          monthlyImpactMinor: r,
          yearlyImpactMinor: r * 12,
        });
      }
    }

    if (before.length > 0) {
      const usual = avg(series(id, before));
      const last = perCategory.get(id)?.get(latest) ?? 0;
      const excess = last - usual;
      if (usual > 0 && last >= usual * UNUSUAL_FACTOR && excess >= bars.excessMinor) {
        ideas.push({
          ...base,
          id: `unusual:${id}`,
          kind: 'unusual',
          title: `${name} was unusually high last month`,
          why: `Last month you spent ${money(last)} on ${name}, against a usual ${money(usual)}. ${barNote(excess, bars.excessMinor, share.excess)}`,
          method: `${money(last)} − ${money(usual)} = ${money(excess)} above usual. If it was a one-off, nothing to do; if it repeats, it is the saving to chase.`,
          params: {
            lastMinor: Math.round(last),
            usualMinor: Math.round(usual),
            excessMinor: Math.round(excess),
            bar: barParams(excess, bars.excessMinor, share.excess),
          },
          monthlyImpactMinor: 0,
          yearlyImpactMinor: 0,
        });
      }
    }
  }

  // The biggest category, for context, only when nothing above already covers it.
  const top = [...names.keys()]
    .filter((id) => !excluded.has(id))
    .map((id) => ({ id, amount: avg(series(id, recentMonths)) }))
    .sort((a, b) => b.amount - a.amount)[0];
  if (top && top.amount > 0 && recentTotal > 0 && !ideas.some((i) => i.categoryId === top.id)) {
    const name = names.get(top.id)!;
    ideas.push({
      id: `top:${top.id}`,
      kind: 'top',
      categoryId: top.id,
      categoryName: name,
      title: `${name} is your biggest cost`,
      why: `${money(top.amount)} a month is ${Math.round((top.amount / recentTotal) * 100)}% of your spending.`,
      method: `${money(top.amount)} ÷ ${money(recentTotal)} = ${Math.round((top.amount / recentTotal) * 100)}%. A 10% cut here would save ${money(top.amount * 0.1)} a month.`,
      params: {
        avgMinor: Math.round(top.amount),
        totalMinor: Math.round(recentTotal),
        sharePercent: Math.round((top.amount / recentTotal) * 100),
        tenthMinor: Math.round(top.amount * 0.1),
      },
      monthlyImpactMinor: 0,
      yearlyImpactMinor: 0,
    });
  }

  return ideas
    .sort((a, b) => b.yearlyImpactMinor - a.yearlyImpactMinor || a.id.localeCompare(b.id))
    .slice(0, MAX_IDEAS);
}

/** How many ideas each level would show right now, so the person sees the effect before choosing. */
export function ideaCounts(
  months: readonly string[],
  byMonth: Readonly<Record<string, readonly CategorySpend[]>>,
  options: Omit<IdeaOptions, 'level'> = {},
): Record<IdeaLevel, number> {
  return {
    fewer: savingsIdeas(months, byMonth, { ...options, level: 'fewer' }).length,
    balanced: savingsIdeas(months, byMonth, { ...options, level: 'balanced' }).length,
    more: savingsIdeas(months, byMonth, { ...options, level: 'more' }).length,
  };
}
