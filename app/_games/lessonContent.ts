// The English taught in each lesson, read straight from the lesson's own data,
// so the Lesson Content page always matches what the games really ask.
// When you add a lesson, add one entry here (lesson id -> its content).

import { questions as tellingTime } from './chiang-mai/lesson-6/Quiz';
import { questions as familyMembers } from './chiang-mai/lesson-4/Quiz';
import { questions as questionWords } from './phuket/lesson-3/Quiz';
import { questions as pronouns } from './phuket/lesson-4/Quiz';
import { questions as heSheHisHer } from './phuket/lesson-5/Quiz';
import { questions as placePrepositions } from './phuket/lesson-6/Quiz';
import { questions as presentSimple } from './phuket/lesson-1/Quiz';
import { questions as haveHas } from './the-golden-baht-casino/lesson-3/Quiz';
import { questions as thereIsThereAre } from './the-golden-baht-casino/lesson-4/Quiz';
import { questions as demonstratives } from './the-golden-baht-casino/lesson-5/Quiz';
import { questions as articles } from './the-golden-baht-casino/lesson-6/Quiz';
import { questions as futureForms } from './pattaya/lesson-3/Quiz';
import { pastBeQuestions, presentBeQuestions } from './the-golden-baht-casino/beQuestions';
import { ALL_QUESTIONS as colorQuestions } from './starter/lesson-1/colorQuestions';
import { QUESTIONS as descriptiveChallenges } from './chiang-mai/lesson-5/challenges';
import { QUESTIONS as pastTenseQuestions } from './pattaya/lesson-1/questions';
import { VERBS } from './pattaya/lesson-2/verbs';
import { BEACH, PLACES, SLOTS } from './pattaya/lesson-4/town';
import { STAGES } from './starter/lesson-3/stages';
import { ANIMAL_LEVELS } from './starter/lesson-6/animals';
import { FOODS } from './chiang-mai/lesson-1/market';
import { CLOTHING_COLORS, CLOTHING_KINDS, COLOR_INFO, KIND_THAI, SUITCASE_ITEMS } from './chiang-mai/lesson-2/clothes';
import { PART_INFO } from './chiang-mai/lesson-3/body';
import { COLORS } from './starter/lessonState';
import { PHRASES, PHRASE_ORDER, WELCOME } from './starter/lesson-4/visits';

export type TopicType = 'grammar' | 'vocabulary';

export type ContentQuestion = {
  question: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  thai?: string;
};

export type ContentWord = {
  en: string;
  th?: string;
  emoji?: string;
  /** Small extra detail, e.g. plural form or the number itself. */
  note?: string;
};

export type LessonContent = {
  topicType: TopicType;
  /** The language point in a few words, e.g. "have / has". */
  focus: string;
  questions?: ContentQuestion[];
  words?: ContentWord[];
  /** Where the content lives in the code, relative to app/_games. */
  sources: string[];
};

type QuizLike = { q: string; options: string[]; answer: number; thai?: string };
const fromQuiz = (items: QuizLike[]): ContentQuestion[] =>
  items.map(({ q, options, answer, thai }) => ({ question: q, options, answer, thai }));

const uniqueBy = <T,>(items: T[], key: (item: T) => string): T[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
};

const animalRounds = ANIMAL_LEVELS.flatMap((level) => level.rounds);

export const LESSON_CONTENT: Record<string, LessonContent> = {
  // 🌱 Starter
  colors: {
    topicType: 'vocabulary',
    focus: 'colour words',
    questions: fromQuiz(colorQuestions),
    sources: ['starter/lesson-1/colorQuestions.ts'],
  },
  'color-mixing': {
    topicType: 'vocabulary',
    focus: 'colour words',
    words: COLORS.map((color) => ({ en: color })),
    sources: ['starter/lessonState.ts (COLORS)'],
  },
  numbers: {
    topicType: 'vocabulary',
    focus: 'numbers 1–1000',
    words: uniqueBy(
      STAGES.flatMap((stage) => stage.numbers),
      (entry) => String(entry.value),
    ).map((entry) => ({ en: entry.en, th: entry.th, note: String(entry.value) })),
    sources: ['starter/lesson-3/stages.tsx'],
  },
  greetings: {
    topicType: 'vocabulary',
    focus: 'hello, goodbye, good morning…',
    words: [
      ...PHRASE_ORDER.map((id) => ({
        en: PHRASES[id].en,
        th: PHRASES[id].th,
        emoji: PHRASES[id].emoji,
        note: PHRASES[id].when,
      })),
      { en: WELCOME.en, th: WELCOME.th, emoji: '😊', note: 'friends reply to Thank you (heard, not chosen)' },
    ],
    sources: ['starter/lesson-4/visits.ts'],
  },
  'i-and-you': { topicType: 'grammar', focus: 'I / you, I am / you are', sources: [] },
  animals: {
    topicType: 'vocabulary',
    focus: 'animals and what they eat',
    words: [
      ...uniqueBy(animalRounds, (round) => round.animal).map((round) => ({
        en: round.animal,
        th: round.animalTh,
        emoji: round.animalEmoji,
        note: 'animal',
      })),
      ...uniqueBy(animalRounds, (round) => round.food).map((round) => ({
        en: round.food,
        th: round.foodTh,
        emoji: round.foodEmoji,
        note: 'food',
      })),
    ],
    sources: ['starter/lesson-6/animals.ts'],
  },

  // 🐘 Chiang Mai
  food: {
    topicType: 'vocabulary',
    focus: 'food words with a / an / some',
    words: Object.values(FOODS).map((food) => ({
      en: food.name,
      th: food.thai,
      emoji: food.emoji,
      note: `${food.article} ${food.name} · ${food.plural}`,
    })),
    sources: ['chiang-mai/lesson-1/market.ts'],
  },
  clothing: {
    topicType: 'vocabulary',
    focus: 'clothes + colours',
    words: [
      ...CLOTHING_KINDS.map((kind) => ({ en: kind, th: KIND_THAI[kind], note: 'clothes' })),
      ...CLOTHING_COLORS.map((color) => ({ en: color, th: COLOR_INFO[color].thai, note: 'colour' })),
      ...Object.values(SUITCASE_ITEMS).map((item) => ({ en: item.name, th: item.thai, emoji: item.emoji, note: 'suitcase' })),
    ],
    sources: ['chiang-mai/lesson-2/clothes.ts'],
  },
  'body-parts': {
    topicType: 'vocabulary',
    focus: 'body parts, singular / plural',
    words: Object.values(PART_INFO).map((part) => ({ en: part.singular, th: part.thai, note: `plural: ${part.plural}` })),
    sources: ['chiang-mai/lesson-3/body.ts'],
  },
  'family-members': {
    topicType: 'vocabulary',
    focus: 'family words',
    questions: fromQuiz(familyMembers),
    sources: ['chiang-mai/lesson-4/Quiz.tsx'],
  },
  'descriptive-vocabulary': {
    topicType: 'vocabulary',
    focus: 'adjectives (hot, cold, cheap…)',
    questions: descriptiveChallenges.map(({ prompt, options, answer }) => ({ question: prompt, options, answer })),
    sources: ['chiang-mai/lesson-5/challenges.ts'],
  },
  'telling-time': {
    topicType: 'vocabulary',
    focus: 'AM / PM, 24-hour time, parts of the day',
    questions: fromQuiz(tellingTime),
    sources: ['chiang-mai/lesson-6/Quiz.tsx'],
  },

  // 🎰 The Golden Baht Casino
  'be-present': {
    topicType: 'grammar',
    focus: 'is / am / are',
    questions: fromQuiz(presentBeQuestions),
    sources: ['the-golden-baht-casino/beQuestions.ts'],
  },
  'be-past': {
    topicType: 'grammar',
    focus: 'was / were',
    questions: fromQuiz(pastBeQuestions),
    sources: ['the-golden-baht-casino/beQuestions.ts'],
  },
  'have-has': { topicType: 'grammar', focus: 'have / has', questions: fromQuiz(haveHas), sources: ['the-golden-baht-casino/lesson-3/Quiz.tsx'] },
  'there-is-there-are': {
    topicType: 'grammar',
    focus: 'there is / there are',
    questions: fromQuiz(thereIsThereAre),
    sources: ['the-golden-baht-casino/lesson-4/Quiz.tsx'],
  },
  demonstratives: {
    topicType: 'grammar',
    focus: 'this / that / these / those',
    questions: fromQuiz(demonstratives),
    sources: ['the-golden-baht-casino/lesson-5/Quiz.tsx'],
  },
  articles: { topicType: 'grammar', focus: 'a / an / the', questions: fromQuiz(articles), sources: ['the-golden-baht-casino/lesson-6/Quiz.tsx'] },

  // 🏝️ Phuket
  'present-simple': {
    topicType: 'grammar',
    focus: 'present simple (I work / she works)',
    questions: fromQuiz(presentSimple),
    sources: ['phuket/lesson-1/Quiz.tsx'],
  },
  'negative-sentences': { topicType: 'grammar', focus: "don't / doesn't / isn't", sources: [] },
  questions: {
    topicType: 'grammar',
    focus: 'do / does / did questions',
    questions: fromQuiz(questionWords),
    sources: ['phuket/lesson-3/Quiz.tsx'],
  },
  pronouns: {
    topicType: 'grammar',
    focus: 'me / my, you / your',
    questions: fromQuiz(pronouns),
    sources: ['phuket/lesson-4/Quiz.tsx'],
  },
  'he-she-his-her': {
    topicType: 'grammar',
    focus: 'he / she, his / her',
    questions: fromQuiz(heSheHisHer),
    sources: ['phuket/lesson-5/Quiz.tsx'],
  },
  'place-prepositions': {
    topicType: 'grammar',
    focus: 'in / on / at / under…',
    questions: fromQuiz(placePrepositions),
    sources: ['phuket/lesson-6/Quiz.tsx'],
  },

  // 🌊 Pattaya
  'past-tense-verbs': {
    topicType: 'grammar',
    focus: 'past simple verbs',
    questions: fromQuiz(pastTenseQuestions),
    sources: ['pattaya/lesson-1/questions.ts'],
  },
  'irregular-verbs': {
    topicType: 'grammar',
    focus: 'irregular verbs: base → past → participle',
    words: VERBS.map((verb) => ({ en: `${verb.base} → ${verb.past} → ${verb.participle}`, th: verb.thai })),
    sources: ['pattaya/lesson-2/verbs.ts'],
  },
  'future-forms': {
    topicType: 'grammar',
    focus: 'will / going to',
    questions: fromQuiz(futureForms),
    sources: ['pattaya/lesson-3/Quiz.tsx'],
  },
  'places-directions': {
    topicType: 'vocabulary',
    focus: 'places in town, left / right / straight on, opposite',
    words: [
      ...[...PLACES, BEACH].map((place) => ({ en: place.en, th: place.th, emoji: place.emoji })),
      ...SLOTS.map((slot) => ({ en: slot.directions, th: slot.directionsTh })),
      { en: 'opposite', th: 'ตรงข้าม' },
    ],
    sources: ['pattaya/lesson-4/town.ts'],
  },
  'days-months': { topicType: 'vocabulary', focus: 'days of the week, months', sources: [] },
  weather: { topicType: 'vocabulary', focus: 'sunny, rainy, hot, cold…', sources: [] },
};
