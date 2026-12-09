import type { Language } from '../../i18n/language';

/** English and Macedonian are always written; other languages fall back to English. */
type Translated = Record<'en' | 'mk', string> & Partial<Record<Language, string>>;

export function inLanguage(value: Translated, language: Language): string {
  return value[language] ?? value.en;
}

export interface Quote {
  /** The sentence in each language. */
  text: Translated;
  /** The author's name in each language. */
  author: Translated;
}

const BUFFETT = { en: 'Warren Buffett', mk: 'Ворен Бафет' };
const FRANKLIN = { en: 'Benjamin Franklin', mk: 'Бенџамин Френклин' };
const MUNGER = { en: 'Charlie Munger', mk: 'Чарли Мангер' };
const BOGLE = { en: 'John C. Bogle', mk: 'Џон Богл' };
const GRAHAM = { en: 'Benjamin Graham', mk: 'Бенџамин Греам' };
const LYNCH = { en: 'Peter Lynch', mk: 'Питер Линч' };
const RAMSEY = { en: 'Dave Ramsey', mk: 'Дејв Ремзи' };
const KIYOSAKI = { en: 'Robert Kiyosaki', mk: 'Роберт Кијосаки' };
const SENECA = { en: 'Seneca', mk: 'Сенека' };
const ROHN = { en: 'Jim Rohn', mk: 'Џим Рон' };
const HOUSEL = { en: 'Morgan Housel', mk: 'Морган Хаусел' };

/** Well-known sentences about money, in the order they are shown. New ones go at the end. */
export const QUOTES: readonly Quote[] = [
  {
    author: BUFFETT,
    text: {
      en: 'Do not save what is left after spending; spend what is left after saving.',
      mk: 'Не штедете го она што останува по трошењето; трошете го она што останува по штедењето.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'A penny saved is a penny earned.',
      mk: 'Заштедена пара е заработена пара.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Price is what you pay. Value is what you get.',
      mk: 'Цената е она што го плаќате. Вредноста е она што го добивате.',
    },
  },
  {
    author: MUNGER,
    text: {
      en: 'The first rule of compounding: never interrupt it unnecessarily.',
      mk: 'Првото правило на сложената камата: никогаш не ја прекинувајте без потреба.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'Beware of little expenses; a small leak will sink a great ship.',
      mk: 'Чувајте се од ситните трошоци; мала дупка може да потопи голем брод.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Someone is sitting in the shade today because someone planted a tree long ago.',
      mk: 'Некој седи во сенка денес затоа што некој одамна посадил дрво.',
    },
  },
  {
    author: BOGLE,
    text: {
      en: 'Time is your friend; impulse is your enemy.',
      mk: 'Времето е ваш пријател; импулсот е ваш непријател.',
    },
  },
  {
    author: GRAHAM,
    text: {
      en: "The investor's chief problem, and even his worst enemy, is likely to be himself.",
      mk: 'Најголемиот проблем на инвеститорот, па и неговиот најголем непријател, веројатно е тој самиот.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Risk comes from not knowing what you are doing.',
      mk: 'Ризикот доаѓа од тоа што не знаете што правите.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'An investment in knowledge pays the best interest.',
      mk: 'Вложувањето во знаење носи најдобра камата.',
    },
  },
  {
    author: KIYOSAKI,
    text: {
      en: 'It is not how much money you make, but how much you keep.',
      mk: 'Не е важно колку пари заработувате, туку колку задржувате.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Be fearful when others are greedy, and greedy when others are fearful.',
      mk: 'Плашете се кога другите се алчни, а бидете алчни кога другите се плашат.',
    },
  },
  {
    author: LYNCH,
    text: {
      en: 'Know what you own, and know why you own it.',
      mk: 'Знајте што поседувате и зошто го поседувате.',
    },
  },
  {
    author: RAMSEY,
    text: {
      en: 'If you will live like no one else, later you can live like no one else.',
      mk: 'Ако денес живеете како никој друг, подоцна ќе можете да живеете како никој друг.',
    },
  },
  {
    author: HOUSEL,
    text: {
      en: "Wealth is what you don't see.",
      mk: 'Богатството е она што не се гледа.',
    },
  },
  {
    author: BOGLE,
    text: {
      en: "Don't look for the needle in the haystack. Just buy the haystack.",
      mk: 'Не барајте игла во купа сено. Купете ја целата купа.',
    },
  },
  {
    author: SENECA,
    text: {
      en: 'It is not the man who has too little, but the man who craves more, that is poor.',
      mk: 'Не е сиромав оној што има малку, туку оној што копнее за повеќе.',
    },
  },
  {
    author: ROHN,
    text: {
      en: 'Formal education will make you a living; self-education will make you a fortune.',
      mk: 'Формалното образование ви носи егзистенција; самообразованието ви носи богатство.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Rule No. 1: never lose money. Rule No. 2: never forget rule No. 1.',
      mk: 'Правило бр. 1: никогаш не губете пари. Правило бр. 2: никогаш не го заборавајте правилото бр. 1.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'The more you learn, the more you earn.',
      mk: 'Колку повеќе учите, толку повеќе заработувате.',
    },
  },
];

const MS_PER_DAY = 86_400_000;

/** The quote for a calendar day ("2026-12-06"): the same all day, a new one the next day. */
export function quoteForDay(day: string, quotes: readonly Quote[] = QUOTES): Quote {
  const [year = 1970, month = 1, date = 1] = day.split('-').map(Number);
  const dayNumber = Math.floor(Date.UTC(year, month - 1, date) / MS_PER_DAY);
  return quotes[((dayNumber % quotes.length) + quotes.length) % quotes.length]!;
}
