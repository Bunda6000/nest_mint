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
const SENECA = { en: 'Seneca', mk: 'Сенека', fr: 'Sénèque' };
const ROHN = { en: 'Jim Rohn', mk: 'Џим Рон' };
const HOUSEL = { en: 'Morgan Housel', mk: 'Морган Хаусел' };

/** Well-known sentences about money, in the order they are shown. New ones go at the end. */
export const QUOTES: readonly Quote[] = [
  {
    author: BUFFETT,
    text: {
      en: 'Do not save what is left after spending; spend what is left after saving.',
      mk: 'Не штедете го она што останува по трошењето; трошете го она што останува по штедењето.',
      de: 'Spare nicht, was nach dem Ausgeben übrig bleibt; gib aus, was nach dem Sparen übrig bleibt.',
      fr: 'N’épargnez pas ce qu’il reste après les dépenses ; dépensez ce qu’il reste après l’épargne.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'A penny saved is a penny earned.',
      mk: 'Заштедена пара е заработена пара.',
      de: 'Ein gesparter Pfennig ist ein verdienter Pfennig.',
      fr: 'Un sou économisé est un sou gagné.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Price is what you pay. Value is what you get.',
      mk: 'Цената е она што го плаќате. Вредноста е она што го добивате.',
      de: 'Der Preis ist, was du zahlst. Der Wert ist, was du bekommst.',
      fr: 'Le prix est ce que vous payez. La valeur est ce que vous obtenez.',
    },
  },
  {
    author: MUNGER,
    text: {
      en: 'The first rule of compounding: never interrupt it unnecessarily.',
      mk: 'Првото правило на сложената камата: никогаш не ја прекинувајте без потреба.',
      de: 'Die erste Regel des Zinseszinses: Unterbrich ihn nie unnötig.',
      fr: 'La première règle des intérêts composés : ne jamais les interrompre sans nécessité.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'Beware of little expenses; a small leak will sink a great ship.',
      mk: 'Чувајте се од ситните трошоци; мала дупка може да потопи голем брод.',
      de: 'Hüte dich vor kleinen Ausgaben; ein kleines Leck bringt ein großes Schiff zum Sinken.',
      fr: 'Méfiez-vous des petites dépenses ; une petite fuite peut couler un grand navire.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Someone is sitting in the shade today because someone planted a tree long ago.',
      mk: 'Некој седи во сенка денес затоа што некој одамна посадил дрво.',
      de: 'Heute sitzt jemand im Schatten, weil vor langer Zeit jemand einen Baum gepflanzt hat.',
      fr: 'Quelqu’un est assis à l’ombre aujourd’hui parce que quelqu’un a planté un arbre il y a longtemps.',
    },
  },
  {
    author: BOGLE,
    text: {
      en: 'Time is your friend; impulse is your enemy.',
      mk: 'Времето е ваш пријател; импулсот е ваш непријател.',
      de: 'Zeit ist dein Freund; Impulsivität ist dein Feind.',
      fr: 'Le temps est votre ami ; l’impulsion est votre ennemie.',
    },
  },
  {
    author: GRAHAM,
    text: {
      en: "The investor's chief problem, and even his worst enemy, is likely to be himself.",
      mk: 'Најголемиот проблем на инвеститорот, па и неговиот најголем непријател, веројатно е тој самиот.',
      de: 'Das größte Problem des Anlegers, ja sogar sein schlimmster Feind, ist wahrscheinlich er selbst.',
      fr: 'Le principal problème de l’investisseur, et même son pire ennemi, c’est probablement lui-même.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Risk comes from not knowing what you are doing.',
      mk: 'Ризикот доаѓа од тоа што не знаете што правите.',
      de: 'Risiko entsteht, wenn man nicht weiß, was man tut.',
      fr: 'Le risque vient de ne pas savoir ce que l’on fait.',
    },
  },
  {
    author: FRANKLIN,
    text: {
      en: 'An investment in knowledge pays the best interest.',
      mk: 'Вложувањето во знаење носи најдобра камата.',
      de: 'Eine Investition in Wissen bringt die besten Zinsen.',
      fr: 'Un investissement dans le savoir rapporte les meilleurs intérêts.',
    },
  },
  {
    author: KIYOSAKI,
    text: {
      en: 'It is not how much money you make, but how much you keep.',
      mk: 'Не е важно колку пари заработувате, туку колку задржувате.',
      de: 'Es kommt nicht darauf an, wie viel Geld du verdienst, sondern wie viel du behältst.',
      fr: 'Ce qui compte, ce n’est pas combien d’argent vous gagnez, mais combien vous en gardez.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Be fearful when others are greedy, and greedy when others are fearful.',
      mk: 'Плашете се кога другите се алчни, а бидете алчни кога другите се плашат.',
      de: 'Sei ängstlich, wenn andere gierig sind, und gierig, wenn andere ängstlich sind.',
      fr: 'Soyez craintif quand les autres sont avides, et avide quand les autres sont craintifs.',
    },
  },
  {
    author: LYNCH,
    text: {
      en: 'Know what you own, and know why you own it.',
      mk: 'Знајте што поседувате и зошто го поседувате.',
      de: 'Wisse, was du besitzt, und wisse, warum du es besitzt.',
      fr: 'Sachez ce que vous possédez, et sachez pourquoi vous le possédez.',
    },
  },
  {
    author: RAMSEY,
    text: {
      en: 'If you will live like no one else, later you can live like no one else.',
      mk: 'Ако денес живеете како никој друг, подоцна ќе можете да живеете како никој друг.',
      de: 'Wenn du heute lebst wie kein anderer, kannst du später leben wie kein anderer.',
      fr: 'Si vous vivez comme personne d’autre, plus tard vous pourrez vivre comme personne d’autre.',
    },
  },
  {
    author: HOUSEL,
    text: {
      en: "Wealth is what you don't see.",
      mk: 'Богатството е она што не се гледа.',
      de: 'Reichtum ist das, was man nicht sieht.',
      fr: 'La richesse, c’est ce que l’on ne voit pas.',
    },
  },
  {
    author: BOGLE,
    text: {
      en: "Don't look for the needle in the haystack. Just buy the haystack.",
      mk: 'Не барајте игла во купа сено. Купете ја целата купа.',
      de: 'Such nicht die Nadel im Heuhaufen. Kauf einfach den ganzen Heuhaufen.',
      fr: 'Ne cherchez pas l’aiguille dans la botte de foin. Achetez simplement la botte de foin.',
    },
  },
  {
    author: SENECA,
    text: {
      en: 'It is not the man who has too little, but the man who craves more, that is poor.',
      mk: 'Не е сиромав оној што има малку, туку оној што копнее за повеќе.',
      de: 'Nicht der ist arm, der zu wenig hat, sondern der, der nach mehr verlangt.',
      fr: 'Ce n’est pas celui qui a trop peu qui est pauvre, mais celui qui désire davantage.',
    },
  },
  {
    author: ROHN,
    text: {
      en: 'Formal education will make you a living; self-education will make you a fortune.',
      mk: 'Формалното образование ви носи егзистенција; самообразованието ви носи богатство.',
      de: 'Schulbildung sichert dir den Lebensunterhalt; Selbstbildung macht dich vermögend.',
      fr: 'L’école vous fera gagner votre vie ; l’autoformation vous fera faire fortune.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'Rule No. 1: never lose money. Rule No. 2: never forget rule No. 1.',
      mk: 'Правило бр. 1: никогаш не губете пари. Правило бр. 2: никогаш не го заборавајте правилото бр. 1.',
      de: 'Regel Nr. 1: Verliere nie Geld. Regel Nr. 2: Vergiss nie Regel Nr. 1.',
      fr: 'Règle n° 1 : ne jamais perdre d’argent. Règle n° 2 : ne jamais oublier la règle n° 1.',
    },
  },
  {
    author: BUFFETT,
    text: {
      en: 'The more you learn, the more you earn.',
      mk: 'Колку повеќе учите, толку повеќе заработувате.',
      de: 'Je mehr du lernst, desto mehr verdienst du.',
      fr: 'Plus vous apprenez, plus vous gagnez.',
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
