// Pattaya lesson 4: Questions (do / does / did)
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// Every question has a clue that picks one form: a habit word (usually, every…) for
// Do / Does, a past time (yesterday, last…, ago) for Did. Without one, "Do you like…?"
// and "Did you like…?" would both be right. The last few practise the base verb after
// Do / Does / Did. The right answer is always options[0]; MazeQuiz shuffles them.
const DO = 'I / you / we / they, now or usually → Do: Do you walk to school?';
const DOES = 'he / she / it, now or usually → Does: Does she live here?';
const DID = 'In the past (yesterday, last week, ago) → Did, for everyone: Did he go?';
const BASE = 'After Do / Does / Did, use the base verb: Does she speak…? Did he go…? (ไม่เติม s และไม่ผันเป็นอดีต)';

export const questions: QuizQuestion[] = [
  // Do: I / you / we / they
  { q: '_______ you usually walk to school?', options: ['Do', 'Does', 'Did', 'Are'], answer: 0, why: DO },
  { q: '_______ they play football every weekend?', options: ['Do', 'Does', 'Did', 'Are'], answer: 0, why: DO },
  { q: '_______ your parents usually speak English at home?', options: ['Do', 'Does', 'Did', 'Are'], answer: 0, why: DO },
  { q: '_______ you often eat breakfast at home?', options: ['Do', 'Does', 'Did', 'Are'], answer: 0, why: DO },
  { q: "_______ we need our books for tomorrow's class?", options: ['Do', 'Does', 'Did', 'Are'], answer: 0, why: DO },
  // Does: he / she / it
  { q: '_______ she live near here now?', options: ['Does', 'Do', 'Did', 'Is'], answer: 0, why: DOES },
  { q: '_______ he work at the hospital every day?', options: ['Does', 'Do', 'Did', 'Is'], answer: 0, why: DOES },
  { q: '_______ your sister have a cat now?', options: ['Does', 'Do', 'Did', 'Is'], answer: 0, why: DOES },
  { q: '_______ it rain a lot in Phuket every September?', options: ['Does', 'Do', 'Did', 'Is'], answer: 0, why: DOES },
  { q: '_______ the bus stop here every morning?', options: ['Does', 'Do', 'Did', 'Is'], answer: 0, why: DOES },
  // Did: the past
  { q: '_______ you see that film last weekend?', options: ['Did', 'Do', 'Does', 'Are'], answer: 0, why: DID },
  { q: '_______ she call you yesterday?', options: ['Did', 'Does', 'Do', 'Is'], answer: 0, why: DID },
  { q: '_______ they come to the party last night?', options: ['Did', 'Do', 'Does', 'Are'], answer: 0, why: DID },
  { q: '_______ he go to school yesterday?', options: ['Did', 'Does', 'Do', 'Is'], answer: 0, why: DID },
  { q: '_______ your brother visit Phuket two years ago?', options: ['Did', 'Does', 'Do', 'Is'], answer: 0, why: DID },
  { q: '_______ it rain yesterday?', options: ['Did', 'Does', 'Do', 'Is'], answer: 0, why: DID },
  // the base verb after Do / Does / Did
  { q: 'Does she _______ English every day?', options: ['speak', 'speaks', 'spoke', 'speaking'], answer: 0, why: BASE },
  { q: 'Does he _______ tennis every Sunday?', options: ['play', 'plays', 'played', 'playing'], answer: 0, why: BASE },
  { q: 'Did you _______ your homework last night?', options: ['do', 'did', 'does', 'done'], answer: 0, why: BASE },
  { q: 'Did she _______ to the beach yesterday?', options: ['go', 'went', 'goes', 'gone'], answer: 0, why: BASE },
];

const RULES: QuizRule[] = [
  { form: 'Do', uses: 'I / you / we / they · now or usually' },
  { form: 'Does', uses: 'he / she / it · now or usually' },
  { form: 'Did', uses: 'everyone · in the past (yesterday, last…, ago)' },
  { form: '+ base verb', uses: 'Does she speak…? · Did he go…?' },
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
