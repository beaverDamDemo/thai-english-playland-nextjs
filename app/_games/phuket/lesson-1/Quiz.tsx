// Phuket lesson 1: Pronouns (me / my, you / your)
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// Each sentence says whose thing it is, or who gets the action, so only one word fits
// (no "I think ___ phone is ringing", where my and your are both right). When the blank
// starts the sentence, the options are capitalised. The right answer is always
// options[0]; MazeQuiz shuffles them.
const ME = 'me = the speaker gets the action: help me, give me, for me (ฉัน ผู้ถูกกระทำ)';
const MY = 'my + a thing = it belongs to the speaker: my bag, my name (ของฉัน)';
const YOU = 'you = the listener gets the action: I see you, for you (คุณ ผู้ถูกกระทำ)';
const YOUR = 'your + a thing = it belongs to the listener: your bag, your name (ของคุณ)';

const lower = ['me', 'my', 'you', 'your'];
const upper = ['Me', 'My', 'You', 'Your'];
/** The four options with the right one first. */
const opts = (right: string, start = false) => {
  const set = start ? upper : lower;
  const i = lower.indexOf(right.toLowerCase());
  return [set[i], ...set.filter((_, j) => j !== i)];
};

export const questions: QuizQuestion[] = [
  // my
  { q: 'I brush _______ teeth every morning.', options: opts('my'), answer: 0, why: MY },
  { q: 'I always wash _______ hands before I eat.', options: opts('my'), answer: 0, why: MY },
  { q: 'This is _______ bedroom. I sleep here.', options: opts('my'), answer: 0, why: MY },
  { q: '_______ name is Nok. Nice to meet you!', options: opts('my', true), answer: 0, why: MY },
  { q: 'I love _______ grandma. She makes the best mango sticky rice.', options: opts('my'), answer: 0, why: MY },
  // your
  { q: 'You look cold. Put on _______ jacket.', options: opts('your'), answer: 0, why: YOUR },
  { q: '"What\'s _______ name?" "My name is Ben."', options: opts('your'), answer: 0, why: YOUR },
  { q: "Don't forget _______ homework, Tom!", options: opts('your'), answer: 0, why: YOUR },
  { q: 'Is this _______ bag? I found it under your desk.', options: opts('your'), answer: 0, why: YOUR },
  { q: 'You have a cat? What color is _______ cat?', options: opts('your'), answer: 0, why: YOUR },
  // me
  { q: 'This box is very heavy. Can you help _______, please?', options: opts('me'), answer: 0, why: ME },
  { q: 'Please give _______ the salt. I want some on my rice.', options: opts('me'), answer: 0, why: ME },
  { q: 'My grandma sent _______ a letter. I read it this morning.', options: opts('me'), answer: 0, why: ME },
  { q: 'Thank you for helping _______ with my homework!', options: opts('me'), answer: 0, why: ME },
  { q: "I don't understand. Can you explain it to _______ again?", options: opts('me'), answer: 0, why: ME },
  // you
  { q: 'Happy birthday! I have a present for _______.', options: opts('you'), answer: 0, why: YOU },
  { q: "I can't hear _______. Can you speak louder?", options: opts('you'), answer: 0, why: YOU },
  { q: 'Hello, I\'m Ben. Nice to meet _______!', options: opts('you'), answer: 0, why: YOU },
  { q: 'I will call _______ tomorrow. What is your phone number?', options: opts('you'), answer: 0, why: YOU },
  { q: 'I miss _______! Please come back soon.', options: opts('you'), answer: 0, why: YOU },
];

const RULES: QuizRule[] = [
  { form: 'me / you', uses: 'gets the action: help me · I see you' },
  { form: 'my / your', uses: 'owns a thing: my bag · your name' },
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
