// Phuket lesson 4: Present Simple
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// Habits and facts ("every day", "on Sundays"), so the present simple is the only fit.
// Wrong options are the usual mistakes: no -s after he / she / it, -s after I / you,
// a bare -ing form, "is" + verb, and misspelt -s endings. The right answer is always
// options[0]; MazeQuiz shuffles them.
const HE_S = 'he / she / it → verb + s: she walks (เอกพจน์บุรุษที่ 3 เติม s)';
const NO_S = 'I / you / we / they → the base verb, no -s: I eat';
const ES = 'Verbs ending in -sh, -ch, -s, -x, -o → add -es: brushes, watches, goes';
const IES = 'Consonant + y → change y to -ies: cry → cries, study → studies';
const HAS = 'have → has for he / she / it: he has two cats';
const NEG = "I / you / we / they → don't · he / she / it → doesn't (+ base verb)";
const AFTER_DOES = "After doesn't, use the base verb, no -s: she doesn't drink";

export const questions: QuizQuestion[] = [
  // he / she / it + s
  { q: 'She _______ to school every day.', options: ['walks', 'walk', 'walking', 'is walk'], answer: 0, why: HE_S },
  { q: 'My brother _______ football on Sundays.', options: ['plays', 'play', 'playing', 'is play'], answer: 0, why: HE_S },
  { q: 'My father _______ the bus to work every morning.', options: ['takes', 'take', 'taking', 'is take'], answer: 0, why: HE_S },
  { q: "The shop _______ at 9 o'clock every day.", options: ['opens', 'open', 'opening', 'are open'], answer: 0, why: HE_S },
  { q: 'Water _______ at 100 degrees.', options: ['boils', 'boil', 'boiling', 'is boil'], answer: 0, why: HE_S },
  // I / you / we / they: no s
  { q: 'I _______ rice every morning.', options: ['eat', 'eats', 'eating', 'am eat'], answer: 0, why: NO_S },
  { q: 'We _______ English on Mondays and Fridays.', options: ['study', 'studies', 'studying', 'are study'], answer: 0, why: NO_S },
  { q: 'You _______ very good English!', options: ['speak', 'speaks', 'speaking', 'are speak'], answer: 0, why: NO_S },
  // -es and -ies
  { q: 'He _______ his teeth twice a day.', options: ['brushes', 'brushs', 'brush', 'brushing'], answer: 0, why: ES },
  { q: 'She _______ TV after dinner every evening.', options: ['watches', 'watchs', 'watch', 'watching'], answer: 0, why: ES },
  { q: 'My mother _______ to the market every Saturday.', options: ['goes', 'gos', 'go', 'going'], answer: 0, why: ES },
  { q: 'The baby _______ every night.', options: ['cries', 'crys', 'cry', 'crying'], answer: 0, why: IES },
  { q: 'My sister _______ English at university.', options: ['studies', 'studys', 'study', 'studying'], answer: 0, why: IES },
  // has
  { q: 'He _______ two cats and a dog.', options: ['has', 'have', 'haves', 'having'], answer: 0, why: HAS },
  // negatives
  { q: 'I _______ like spicy food.', options: ["don't", "doesn't", "isn't", 'not'], answer: 0, why: NEG },
  { q: 'We _______ work on Sundays.', options: ["don't", "doesn't", "aren't", 'not'], answer: 0, why: NEG },
  { q: 'He _______ eat meat.', options: ["doesn't", "don't", "isn't", 'not'], answer: 0, why: NEG },
  { q: 'My cat _______ like water.', options: ["doesn't", "don't", "isn't", 'not'], answer: 0, why: NEG },
  { q: "She doesn't _______ coffee.", options: ['drink', 'drinks', 'drinking', 'drank'], answer: 0, why: AFTER_DOES },
  { q: "Tom doesn't _______ in Bangkok.", options: ['live', 'lives', 'living', 'lived'], answer: 0, why: AFTER_DOES },
];

const RULES: QuizRule[] = [
  { form: 'I / you / we / they', uses: 'base verb: I eat · they play' },
  { form: 'he / she / it', uses: 'verb + s / es / ies: she walks · he goes · it cries' },
  { form: "don't / doesn't", uses: "I don't like · she doesn't like (no -s after doesn't)" },
];

export default function Quiz({
  onComplete,
  primaryColor,
}: {
  onComplete: (score: number, total: number) => void;
  primaryColor: string;
}) {
  return (
    <>
      <QuizRules rules={RULES} />
      <MazeQuiz questions={questions} onComplete={onComplete} primaryColor={primaryColor} shuffleOptions />
    </>
  );
}
