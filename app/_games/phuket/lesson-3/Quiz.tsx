// Phuket lesson 3: Place Prepositions
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// There is no picture, so every sentence carries a clue that allows only one
// preposition ("The milk is cold. It is ___ the fridge." → in, never on or next to).
// The right answer is always options[0]; MazeQuiz shuffles them.
const IN = 'in = inside something: in the fridge, in the bag (ข้างใน)';
const ON = 'on = on top of a surface, touching it: on the table, on the wall (บน)';
const UNDER = 'under = below something: under the bed, under the umbrella (ใต้)';
const NEXT_TO = 'next to = beside, very close: next to me (ข้าง ๆ)';
const AT = 'at + a place where we do something: at home, at school, at the bank (ที่)';

export const questions: QuizQuestion[] = [
  // in
  { q: 'Complete: "The milk is cold. It is ___ the fridge."', options: ['in', 'on', 'under', 'next to'], answer: 0, why: IN },
  { q: 'Complete: "The fish are swimming ___ the water."', options: ['in', 'on', 'under', 'next to'], answer: 0, why: IN },
  { q: 'Complete: "I keep my pens ___ my pencil case."', options: ['in', 'on', 'under', 'next to'], answer: 0, why: IN },
  // on
  { q: 'Complete: "We hang pictures ___ the wall."', options: ['on', 'in', 'under', 'next to'], answer: 0, why: ON },
  { q: 'Complete: "Dinner is ready! Put the plates ___ the table."', options: ['on', 'in', 'under', 'next to'], answer: 0, why: ON },
  // under
  { q: 'Complete: "It is raining. Stand ___ the umbrella!"', options: ['under', 'on', 'in', 'next to'], answer: 0, why: UNDER },
  { q: 'Complete: "The cat is hiding ___ the bed. It is dark down there."', options: ['under', 'on', 'in', 'next to'], answer: 0, why: UNDER },
  // next to
  { q: 'Complete: "Come and sit ___ me, so we can talk."', options: ['next to', 'on', 'in', 'under'], answer: 0, why: NEXT_TO },
  // at
  { q: 'Fill in the blank: "She is ___ home."', options: ['at', 'on', 'under', 'next to'], answer: 0, why: AT },
  { q: 'Fill in the blank: "He is ___ school now."', options: ['at', 'under', 'on', 'next to'], answer: 0, why: AT },
  // place words
  { q: 'Choose the place word: "I study at ___."', options: ['school', 'under', 'next to', 'happy'], answer: 0 },
  { q: 'Choose the place word: "I save money at the ___."', options: ['bank', 'store', 'home', 'table'], answer: 0 },
  { q: 'Choose the place word: "I sleep at ___."', options: ['home', 'bank', 'store', 'next to'], answer: 0 },
  // meanings
  { q: 'Pick the preposition that means inside.', options: ['in', 'on', 'under', 'next to'], answer: 0, why: IN },
  { q: 'Pick the preposition that means above and touching.', options: ['on', 'in', 'under', 'next to'], answer: 0, why: ON },
  { q: 'Pick the preposition that means below.', options: ['under', 'on', 'in', 'next to'], answer: 0, why: UNDER },
  { q: 'Pick the preposition that means beside.', options: ['next to', 'in', 'on', 'under'], answer: 0, why: NEXT_TO },
  // whole sentences
  {
    q: 'Choose the correct sentence.',
    options: ['The bag is on the table.', 'The bag is in the table.', 'The bag is under to table.', 'The bag on is table.'],
    answer: 0,
    why: ON,
  },
  {
    q: 'Choose the correct sentence.',
    options: ['The phone is next to the book.', 'The phone is next the book.', 'The phone next to is book.', 'The phone in next to book.'],
    answer: 0,
    why: NEXT_TO,
  },
  {
    q: 'Choose the incorrect sentence.',
    options: ['The phone is under to table.', 'The book is on the desk.', 'The key is in the bag.', 'The cat is next to the sofa.'],
    answer: 0,
    why: 'Say "under the table": no "to" after under.',
  },
  // reading
  {
    q: 'Choose the best mini-reading answer: "The bag is under the chair." Where is the bag?',
    options: ['under the chair', 'on the chair', 'in the chair', 'next to the chair'],
    answer: 0,
  },
  {
    q: 'Choose the best mini-reading answer: "The bank is next to the store." Where is the bank?',
    options: ['next to the store', 'under the store', 'in the store', 'on the store'],
    answer: 0,
  },
];

const RULES: QuizRule[] = [
  { form: 'in', uses: 'inside: in the fridge' },
  { form: 'on', uses: 'on top, touching: on the table' },
  { form: 'under', uses: 'below: under the bed' },
  { form: 'next to', uses: 'beside: next to me' },
  { form: 'at', uses: 'at home, at school, at the bank' },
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
