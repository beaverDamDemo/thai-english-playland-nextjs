// The English taught in each lesson, read straight from the lesson's own data,
// so the Lesson Content page always matches what the games really ask.
// When you add a lesson, add one entry here (lesson id -> its content).

import { questions as tellingTime } from './pattaya/lesson-1/Quiz';
import { questions as questionWords } from './pattaya/lesson-4/Quiz';
import { BE_ITEMS as PARROT_BE_ITEMS, DO_ITEMS as PARROT_DO_ITEMS, negativeSentence as parrotNegative } from './phuket/lesson-6/negatives';
import { ALL_FACTS as BEACH_TALK_FACTS } from './phuket/lesson-1/talk';
import { ALL_SENTENCES as PICNIC_SENTENCES } from './phuket/lesson-2/picnic';
import { ALL_SENTENCES as DETECTIVE_SENTENCES } from './phuket/lesson-4/suspects';
import { ALL_SPOTS as MONKEY_SPOTS, placeText, placeThai } from './phuket/lesson-3/places';
import { ALL_SENTENCES as ISLAND_SENTENCES } from './phuket/lesson-5/routines';
import { questions as haveHas } from './the-golden-baht-casino/lesson-2/Quiz';
import { questions as thereIsThereAre } from './the-golden-baht-casino/lesson-4/Quiz';
import { questions as demonstratives } from './the-golden-baht-casino/lesson-5/Quiz';
import { questions as articles } from './the-golden-baht-casino/lesson-6/Quiz';
import { DAYS, IN as IN_MONTH, MONTHS, ON as ON_DAY } from './pattaya/lesson-7/calendar';
import { questions as futureForms } from './pattaya/lesson-6/Quiz';
import { questions as wasWere } from './the-golden-baht-casino/lesson-3/Quiz';
import { FORMS as BE_FORMS, LEVELS as BE_PRESENT_LEVELS } from './the-golden-baht-casino/lesson-1/be';
import { LETTERS } from './starter/lesson-1/letters';
import { ALL_QUESTIONS as colorQuestions } from './starter/lesson-2/colorQuestions';
import { OPPOSITES } from './chiang-mai/lesson-4/opposites';
import { WEATHER } from './chiang-mai/lesson-5/weather';
import { MEMBERS } from './chiang-mai/lesson-6/family';
import { QUESTIONS as pastTenseQuestions } from './pattaya/lesson-2/questions';
import { VERBS } from './pattaya/lesson-5/verbs';
import { BEACH, PLACES, SLOTS } from './pattaya/lesson-3/town';
import { STAGES } from './starter/lesson-6/stages';
import { ANIMAL_LEVELS } from './starter/lesson-4/animals';
import { FOODS } from './chiang-mai/lesson-2/market';
import { CLOTHING_COLORS, CLOTHING_KINDS, COLOR_INFO, KIND_THAI, SUITCASE_ITEMS } from './chiang-mai/lesson-3/clothes';
import { PART_INFO } from './starter/lesson-5/body';
import { COLORS, COLOR_THAI } from './starter/lessonState';
import { PHRASES, PHRASE_ORDER, WELCOME } from './starter/lesson-3/visits';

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

/** How hard the English itself is for a Thai learner (not how hard the game is). */
export type EnglishLevel = 1 | 2 | 3 | 4 | 5;

export const ENGLISH_LEVELS: Record<EnglishLevel, { label: string; cefr: string; meaning: string }> = {
  1: { label: 'First words', cefr: 'Pre-A1', meaning: 'single words, no grammar' },
  2: { label: 'Simple', cefr: 'A1', meaning: 'everyday words or one simple pattern' },
  3: { label: 'One rule', cefr: 'A1+', meaning: 'one grammar rule to apply' },
  4: { label: 'Choose by context', cefr: 'A2', meaning: 'choose between forms from the context' },
  5: { label: 'Meaning and use', cefr: 'A2+ / B1', meaning: 'forms differ in meaning or use; exceptions' },
};

export type LessonContent = {
  topicType: TopicType;
  /** English difficulty, 1 (first words) to 5 (meaning and use). See ENGLISH_LEVELS. */
  level: EnglishLevel;
  /** One line: what makes this lesson's English that hard. */
  levelWhy: string;
  /** The language point in a few words, e.g. "have / has". */
  focus: string;
  questions?: ContentQuestion[];
  words?: ContentWord[];
  /** Where the content lives in the code, relative to app/_games. */
  sources: string[];
};

type QuizLike = { q: string; options: string[]; answer: number; thai?: string; clue?: string };
// A clue ("☕ in my hand") goes after the sentence, since the answer depends on it.
const fromQuiz = (items: QuizLike[]): ContentQuestion[] =>
  items.map(({ q, options, answer, thai, clue }) => ({
    question: clue ? `${q} (${clue})` : q,
    options,
    answer,
    thai,
  }));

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
  alphabet: {
    topicType: 'vocabulary',
    level: 1,
    levelWhy: 'Letter names and shapes, upper and lower case, first sounds: no words needed yet.',
    focus: 'A–Z, big and small letters, first sounds, alphabet order',
    words: LETTERS.map((letter) => ({
      en: `${letter.upper} ${letter.lower} · ${letter.word}`,
      th: letter.th,
      emoji: letter.emoji,
      note: letter.thSound ? `${letter.upper} ≈ ${letter.thSound}` : undefined,
    })),
    sources: ['starter/lesson-1/letters.ts'],
  },
  colors: {
    topicType: 'vocabulary',
    level: 1,
    levelWhy: 'Single color words, no grammar: only the seven beginner colors.',
    focus: 'beginner colors: red, orange, yellow, green, blue, black, white',
    questions: fromQuiz(colorQuestions),
    sources: ['starter/lesson-2/colorQuestions.ts'],
  },
  'color-mixing': {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Starts with the beginner colors, then adds orange, purple, gray, pink, brown, black and white; earlier colors come back in later levels.',
    focus: 'beginner and more color words',
    words: COLORS.map((color) => ({ en: color, th: COLOR_THAI[color] })),
    sources: ['starter/lessonState.ts (COLORS)'],
  },
  numbers: {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Number words up to 1,000; big numbers are built from parts (forty-eight, two hundred).',
    focus: 'numbers 1–1000',
    words: uniqueBy(
      STAGES.flatMap((stage) => stage.numbers),
      (entry) => String(entry.value),
    ).map((entry) => ({ en: entry.en, th: entry.th, note: String(entry.value) })),
    sources: ['starter/lesson-6/stages.tsx'],
  },
  greetings: {
    topicType: 'vocabulary',
    level: 1,
    levelWhy: 'Fixed phrases (Hello, Good night, Thank you), picked by situation.',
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
    sources: ['starter/lesson-3/visits.ts'],
  },
  'i-and-you': {
    topicType: 'grammar',
    level: 2,
    levelWhy: 'First sentence pattern: I am / you are. "I" is always the one who talks, so the same fact changes with the speaker.',
    focus: 'I / you, I am / you are',
    words: BEACH_TALK_FACTS.map(({ word, th, emoji }) => ({ en: `I am ${word}. / You are ${word}.`, th: `ฉัน${th} / คุณ${th}`, emoji })),
    sources: ['phuket/lesson-1/talk.ts'],
  },
  animals: {
    topicType: 'vocabulary',
    level: 1,
    levelWhy: 'Single animal words.',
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
    sources: ['starter/lesson-4/animals.ts'],
  },

  // 🐘 Chiang Mai
  food: {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Food words in a sentence, with plurals and "some" for milk, rice…',
    focus: 'food words with a / an / some',
    words: Object.values(FOODS).map((food) => ({
      en: food.name,
      th: food.thai,
      emoji: food.emoji,
      note: `${food.article} ${food.name} · ${food.plural}`,
    })),
    sources: ['chiang-mai/lesson-2/market.ts'],
  },
  clothing: {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Clothes + color words in short instructions (Put on the red T-shirt).',
    focus: 'clothes + colors',
    words: [
      ...CLOTHING_KINDS.map((kind) => ({ en: kind, th: KIND_THAI[kind], note: 'clothes' })),
      ...CLOTHING_COLORS.map((color) => ({ en: color, th: COLOR_INFO[color].thai, note: 'color' })),
      ...Object.values(SUITCASE_ITEMS).map((item) => ({ en: item.name, th: item.thai, emoji: item.emoji, note: 'suitcase' })),
    ],
    sources: ['chiang-mai/lesson-3/clothes.ts'],
  },
  'body-parts': {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Body words with numbers and singular / plural (two eyes, one nose).',
    focus: 'body parts, singular / plural',
    words: Object.values(PART_INFO).map((part) => ({ en: part.singular, th: part.thai, note: `plural: ${part.plural}` })),
    sources: ['starter/lesson-5/body.ts'],
  },
  'family-members': {
    topicType: 'vocabulary',
    level: 3,
    levelWhy: "Family words, then described through others: my mother's sister → aunt (possessive 's).",
    focus: "mother, father, brother, sister, grandmother, grandfather, aunt, uncle, cousin; Who is my mother's sister?",
    words: Object.values(MEMBERS).map((member) => ({
      en: member.word,
      th: member.thai,
      emoji: member.emoji,
      note: member.note,
    })),
    sources: ['chiang-mai/lesson-6/family.ts'],
  },
  'descriptive-vocabulary': {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Common adjectives (hot, cheap, high) and two phrasal verbs (cool down, warm up), learned as pairs of opposites.',
    focus: 'opposites: hot / cold, high / low, cheap / expensive, warm up / cool down',
    words: Object.values(OPPOSITES).flatMap((pair) =>
      pair.map((side, index) => ({
        en: side.word,
        th: side.thai,
        emoji: side.pictures[0].emoji,
        note: `opposite: ${pair[1 - index].word}`,
      })),
    ),
    sources: ['chiang-mai/lesson-4/opposites.ts'],
  },
  'telling-time': {
    topicType: 'vocabulary',
    level: 3,
    levelWhy: 'AM / PM ↔ 24-hour, quarter past / to, "in the morning" vs "at night".',
    focus: 'AM / PM, 24-hour time, parts of the day',
    questions: fromQuiz(tellingTime),
    sources: ['pattaya/lesson-1/Quiz.tsx'],
  },

  // 🎰 The Golden Baht Casino
  'be-present': {
    topicType: 'grammar',
    level: 2,
    levelWhy: 'One rule: I am, he / she / it is, you / we / they are. Thai has no verb "be" to match.',
    focus: 'is / am / are',
    questions: BE_PRESENT_LEVELS.flatMap((level) => level.cards).map((card) => ({
      question: [card.before, '_______', card.after].filter(Boolean).join(' '),
      options: [...BE_FORMS],
      answer: BE_FORMS.indexOf(card.answer),
      thai: card.th,
    })),
    sources: ['the-golden-baht-casino/lesson-1/be.ts'],
  },
  'be-past': {
    topicType: 'grammar',
    level: 3,
    levelWhy: 'Choose present or past from a time word, then was or were.',
    focus: 'was / were',
    questions: fromQuiz(wasWere),
    sources: ['the-golden-baht-casino/lesson-3/Quiz.tsx'],
  },
  'have-has': { topicType: 'grammar', level: 2, levelWhy: 'One agreement rule: he / she / it has, others have.', focus: 'have / has', questions: fromQuiz(haveHas), sources: ['the-golden-baht-casino/lesson-2/Quiz.tsx'] },
  'there-is-there-are': {
    topicType: 'grammar',
    level: 3,
    levelWhy: 'Singular / plural plus negatives with any / no (There are no chairs).',
    focus: 'there is / there are',
    questions: fromQuiz(thereIsThereAre),
    sources: ['the-golden-baht-casino/lesson-4/Quiz.tsx'],
  },
  demonstratives: {
    topicType: 'grammar',
    level: 3,
    levelWhy: 'Two choices at once: near or far, and one or many.',
    focus: 'this / that / these / those',
    questions: fromQuiz(demonstratives),
    sources: ['the-golden-baht-casino/lesson-5/Quiz.tsx'],
  },
  articles: { topicType: 'grammar', level: 4, levelWhy: 'a / an / the / no article: Thai has no articles, so this takes judgment, not one rule.', focus: 'a / an / the', questions: fromQuiz(articles), sources: ['the-golden-baht-casino/lesson-6/Quiz.tsx'] },

  // 🏝️ Phuket
  'present-simple': {
    topicType: 'grammar',
    level: 3,
    levelWhy: "He / she / it + -s / -es / -ies. Thai verbs never change.",
    focus: 'present simple (I work / she works)',
    words: ISLAND_SENTENCES,
    sources: ['phuket/lesson-5/routines.ts'],
  },
  'negative-sentences': {
    topicType: 'grammar',
    level: 3,
    levelWhy: "Thai has one word (ไม่); English needs not after be, or don't / doesn't + the plain verb.",
    focus: "is not / isn't, don't / doesn't",
    words: [...PARROT_BE_ITEMS, ...PARROT_DO_ITEMS].map((item) => ({ en: `${parrotNegative(item)} ${item.truth}`, th: `${item.th} ${item.truthTh}`, emoji: item.emoji })),
    sources: ['phuket/lesson-6/negatives.ts'],
  },
  questions: {
    topicType: 'grammar',
    level: 4,
    levelWhy: 'Do / Does / Did by subject and time, then the base verb (Did he go?, not went).',
    focus: 'do / does / did questions',
    questions: fromQuiz(questionWords),
    sources: ['pattaya/lesson-4/Quiz.tsx'],
  },
  pronouns: {
    topicType: 'grammar',
    level: 2,
    levelWhy: 'me vs my, you vs your: who gets the action vs who owns the thing.',
    focus: 'me / my, you / your',
    words: PICNIC_SENTENCES,
    sources: ['phuket/lesson-2/picnic.ts'],
  },
  'he-she-his-her': {
    topicType: 'grammar',
    level: 3,
    levelWhy: 'Thai เขา covers he / she / him / her; English needs the gender and the role.',
    focus: 'he / she, his / her',
    words: DETECTIVE_SENTENCES,
    sources: ['phuket/lesson-4/suspects.ts'],
  },
  'place-prepositions': {
    topicType: 'grammar',
    level: 2,
    levelWhy: 'in / on / under / next to / at for where things are.',
    focus: 'in / on / at / under…',
    words: MONKEY_SPOTS.map((spot) => ({ en: placeText(spot), th: placeThai(spot) })),
    sources: ['phuket/lesson-3/places.ts'],
  },

  // 🌊 Pattaya
  'past-tense-verbs': {
    topicType: 'grammar',
    level: 3,
    levelWhy: 'Past forms from a time word, regular -ed and common irregular verbs.',
    focus: 'past simple verbs',
    questions: fromQuiz(pastTenseQuestions),
    sources: ['pattaya/lesson-2/questions.ts'],
  },
  'irregular-verbs': {
    topicType: 'grammar',
    level: 4,
    levelWhy: 'Three forms to remember for each verb (go → went → gone).',
    focus: 'irregular verbs: base → past → participle',
    words: VERBS.map((verb) => ({ en: `${verb.base} → ${verb.past} → ${verb.participle}`, th: verb.thai })),
    sources: ['pattaya/lesson-5/verbs.ts'],
  },
  'future-forms': {
    topicType: 'grammar',
    level: 5,
    levelWhy: 'will vs be going to by meaning (plan, sign, decision, offer, promise): both are grammatical, only the use differs.',
    focus: 'will / going to',
    questions: fromQuiz(futureForms),
    sources: ['pattaya/lesson-6/Quiz.tsx'],
  },
  'places-directions': {
    topicType: 'vocabulary',
    level: 3,
    levelWhy: 'Town words and direction phrases; left / right change after a turn.',
    focus: 'places in town, left / right / straight on, opposite',
    words: [
      ...[...PLACES, BEACH].map((place) => ({ en: place.en, th: place.th, emoji: place.emoji })),
      ...SLOTS.map((slot) => ({ en: slot.directions, th: slot.directionsTh })),
      { en: 'opposite', th: 'ตรงข้าม' },
    ],
    sources: ['pattaya/lesson-3/town.ts'],
  },
  'days-months': {
    topicType: 'vocabulary',
    level: 1,
    levelWhy: 'Day and month names and their order; the last questions add on + day, in + month.',
    focus: 'days of the week, months',
    words: [...DAYS, ...MONTHS, ON_DAY, IN_MONTH].map(({ en, th }) => ({ en, th })),
    sources: ['pattaya/lesson-7/calendar.ts'],
  },
  weather: {
    topicType: 'vocabulary',
    level: 2,
    levelWhy: 'Weather words (sunny, rainy), then read in a short sentence: "It\'s rainy today!"',
    focus: 'sunny, rainy, cloudy, windy, stormy, snowy; It\'s … today',
    words: Object.values(WEATHER).map((weather) => ({
      en: weather.word,
      th: weather.thai,
      emoji: weather.pictures[0],
      note: `It's ${weather.word} today.`,
    })),
    sources: ['chiang-mai/lesson-5/weather.ts'],
  },
};
