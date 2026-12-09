import type { CategoryGroupResponse } from '@pennypeak/shared';

/**
 * Words that point to a category, as [group, category] of the default categories. Macedonian
 * (Cyrillic and Latin) and English. A word of up to three letters must stand alone; a longer one
 * counts as the start of a word, so "ресторан" also finds "ресторанот".
 */
const KEYWORDS: ReadonlyArray<{ group: string; category: string; words: string[] }> = [
  {
    group: 'Food',
    category: 'Groceries',
    words: [
      'супермаркет',
      'супер маркет',
      'маркет',
      'тинекс',
      'tinex',
      'веро',
      'vero',
      'рамстор',
      'ramstore',
      'стокомак',
      'stokomak',
      'зито',
      'zito',
      'пекара',
      'пекарница',
      'bakery',
      'месара',
      'млеко',
      'леб',
      'сирење',
      'овошје',
      'зеленчук',
      'пилешко',
      'јајца',
      'supermarket',
      'grocery',
      'groceries',
      'market',
    ],
  },
  {
    group: 'Food',
    category: 'Restaurants',
    words: [
      'ресторан',
      'restaurant',
      'кафе',
      'cafe',
      'coffee',
      'кафеана',
      'пица',
      'пицерија',
      'pizza',
      'бургер',
      'burger',
      'мекдоналдс',
      'mcdonald',
      'гостилница',
      'бар',
      'bar',
      'ќебап',
      'тулумба',
    ],
  },
  {
    group: 'Transport',
    category: 'Fuel',
    words: [
      'бензин',
      'дизел',
      'горива',
      'бензинска',
      'макпетрол',
      'makpetrol',
      'окта',
      'okta',
      'лукоил',
      'lukoil',
      'еко',
      'eko',
      'shell',
      'petrol',
      'fuel',
      'diesel',
      'gasoline',
    ],
  },
  { group: 'Transport', category: 'Tyres', words: ['гуми', 'gumi', 'tyre', 'tire', 'вулканизер'] },
  {
    group: 'Transport',
    category: 'Registration',
    words: ['регистрација на возило', 'регистрација', 'registration'],
  },
  { group: 'Transport', category: 'Green card', words: ['зелен картон', 'green card'] },
  {
    group: 'Health',
    category: 'Pharmacy',
    words: ['аптека', 'apteka', 'фармација', 'pharmacy', 'зегин', 'zegin', 'лек', 'лекови'],
  },
  {
    group: 'Health',
    category: 'Doctor',
    words: [
      'ординација',
      'клиника',
      'болница',
      'лекар',
      'стоматолог',
      'зарна',
      'doctor',
      'clinic',
      'hospital',
      'dental',
    ],
  },
  {
    group: 'Home',
    category: 'Electricity',
    words: ['евн', 'evn', 'струја', 'електрична енергија', 'електрична', 'electricity'],
  },
  {
    group: 'Home',
    category: 'Water',
    words: ['водовод', 'vodovod', 'канализација', 'water supply'],
  },
  {
    group: 'Home',
    category: 'Heating',
    words: ['греење', 'топлификација', 'балкантерм', 'toplifikacija', 'heating', 'balkanterm'],
  },
  {
    group: 'Home',
    category: 'Phone & internet',
    words: [
      'телеком',
      'telekom',
      'македонски телеком',
      'а1',
      'a1',
      'one',
      'вип',
      'интернет',
      'internet',
      'мобилен',
      'телефон',
      'mobile',
      'broadband',
    ],
  },
  {
    group: 'Home',
    category: 'Insurance',
    words: ['осигурување', 'осигурителна', 'sava', 'сава', 'триглав', 'triglav', 'insurance'],
  },
  {
    group: 'Home',
    category: 'Building maintenance',
    words: ['домоуправител', 'одржување на зграда', 'building maintenance'],
  },
  {
    group: 'Entertainment',
    category: 'Streaming',
    words: ['netflix', 'hbo', 'disney', 'spotify', 'youtube', 'apple music', 'prime video'],
  },
  {
    group: 'Entertainment',
    category: 'Subscriptions',
    words: ['претплата', 'subscription', 'icloud', 'google one', 'patreon'],
  },
  {
    group: 'Online',
    category: 'Courses',
    words: ['курс', 'udemy', 'coursera', 'course', 'академија', 'academy'],
  },
  {
    group: 'Online',
    category: 'Online shopping',
    words: ['aliexpress', 'temu', 'amazon', 'ebay', 'shein', 'online'],
  },
  {
    group: 'Other',
    category: 'Clothing',
    words: [
      'облека',
      'кошула',
      'панталони',
      'чевли',
      'јакна',
      'патики',
      'cotton',
      'zara',
      'waikiki',
      'h&m',
      'clothing',
      'shoes',
    ],
  },
  {
    group: 'Household',
    category: 'Household goods',
    words: [
      'ikea',
      'jysk',
      'мебел',
      'детергент',
      'хемија',
      'хигиена',
      'чистење',
      'сунѓер',
      'household',
      'detergent',
    ],
  },
  { group: 'Child', category: 'Kindergarten', words: ['градинка', 'gradinka', 'kindergarten'] },
  {
    group: 'Child',
    category: 'Other',
    words: [
      'играчка',
      'играчки',
      'игра',
      'забавна игра',
      'подарок',
      'гифт',
      'gift',
      'toy',
      'детски',
      'бебе',
      'картолини',
    ],
  },
];

export interface CategorySuggestion {
  categoryId: string;
  /** The word that led to it, shown to the person: "suggested from …". */
  because: string;
}

/** How much a hit on the shop's name counts, against one on an item line. */
const MERCHANT_WEIGHT = 3;
/** Item hits needed when the shop's name says nothing. */
const MIN_ITEM_SCORE = 2;

function pattern(word: string): RegExp {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const short = [...word].length <= 3;
  return new RegExp(`(?<![\\p{L}\\d])${escaped}${short ? '(?![\\p{L}\\d])' : ''}`, 'iu');
}

const COMPILED = KEYWORDS.map((entry) => ({
  ...entry,
  patterns: entry.words.map((word) => ({ word, regex: pattern(word) })),
}));

/**
 * Guesses the category of a bill from who sold it and what is on it (the lines of the receipt or
 * invoice). Only the person's own categories can be suggested, matched by their default names; a
 * category they renamed or removed is simply not offered. A guess never saves anything by itself.
 */
export function suggestCategory(
  merchant: string,
  text: string,
  groups: CategoryGroupResponse[],
): CategorySuggestion | null {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  let best: { id: string; score: number; merchantHit: boolean; because: string } | null = null;
  for (const entry of COMPILED) {
    const category = groups
      .find((g) => g.name === entry.group)
      ?.categories.find((c) => c.name === entry.category && !c.archived);
    if (!category) continue;
    let score = 0;
    let merchantHit = false;
    let because = '';
    for (const { word, regex } of entry.patterns) {
      if (merchant && regex.test(merchant)) {
        score += MERCHANT_WEIGHT;
        merchantHit = true;
        because ||= word;
        continue;
      }
      const hits = lines.filter((line) => regex.test(line)).length;
      if (hits > 0) {
        score += Math.min(hits, 2);
        because ||= word;
      }
    }
    if (score === 0) continue;
    if (!merchantHit && score < MIN_ITEM_SCORE) continue;
    if (!best || score > best.score) best = { id: category.id, score, merchantHit, because };
  }
  return best ? { categoryId: best.id, because: best.because } : null;
}
