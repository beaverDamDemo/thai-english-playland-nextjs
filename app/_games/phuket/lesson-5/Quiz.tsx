// Phuket lesson 5: He / She and His / Her
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';

// [male] / [female] before a name tells the learner whether the person is a man or a woman.
// Options are capitalised when the blank starts a sentence.
const SUBJECT = 'he / she does the action: He plays guitar. She is a nurse. (เขา / เธอ)';
const OWNER = 'his / her + a thing = it belongs to him / her: his dog, her bag (ของเขา / ของเธอ)';
const OBJECT = 'him / her gets the action: I saw her. I gave it to him. (เขา / เธอ ผู้ถูกกระทำ)';

export const questions: QuizQuestion[] = [
  {
    q: '_______ is my brother and he plays guitar.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '_______ is my sister and she loves painting.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[female] Mai can't find _______ phone. She thinks she left it at school.",
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] Johnny has a big dog. _______ dog barks loudly at strangers.',
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: "I met a girl named [female] Emily. _______ name is Emily and she's from Spain.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] John is a dentist. _______ is a dentist who works nearby.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[male] John owns a red car. _______ car is parked in front of the house.',
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[female] Anna lives nearby. _______ house has a red roof and a garden.',
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] Uncle Tom lives in Berlin. _______ is my uncle who lives there.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] Sarah is a nurse and helps people every day. _______ is a nurse who helps people every day.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[female] Sarah's name is written here. _______ name is Sarah and she's from Canada.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[female] Ms. Taylor is a teacher at our school. _______ is a teacher at our school.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[male] David is my cousin and he plays soccer. _______ is my cousin and he plays soccer.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I saw [female] Emily at the store yesterday. I saw _______ at the store yesterday.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: '[male] Alex owns a dog. _______ dog is very friendly.',
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[female] Mia has a cat. _______ cat sleeps all day.',
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] Uncle Paul lives in Paris. _______ is my uncle who lives in Paris.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] Aunt Mary loves gardening. _______ is my aunt who loves gardening.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[male] Mike's phone is ringing. _______ phone is ringing.",
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: "[female] Lisa's purse is on the table. _______ purse is on the table.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] Tom is a student in my class. _______ is a student in my class.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] Dr. Rose is a doctor at the hospital. _______ is a doctor at the hospital.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[male] James left his book on the shelf. _______ book is on the shelf.',
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: "[female] Olivia's keys are in her bag. _______ keys are in her bag.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] Brian studies engineering. _______ is my brother who studies engineering.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] Emma sings beautifully. _______ is my sister who sings beautifully.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] Aunt Lisa teaches science. _______ is my aunt who teaches it.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I gave the flowers to [female] my aunt. I gave the flowers to _______ as a thank-you.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: 'I saw [male] my uncle at the library yesterday. _______ was reading a newspaper near the window.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[male] Tom left his pencil on the desk. _______ pencil is still there next to the notebook.',
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: "[female] Anna's backpack is purple. _______ backpack has stars on it and a keychain.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: 'My cousin [male] Jack plays basketball. _______ is very tall and athletic, just like his dad.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] My sister volunteers often. _______ is very kind and helpful at the shelter.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[male] My uncle goes to the cafe often. _______ likes to sit by the window and read.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I call [female] my aunt every weekend. I talk to _______ on Sundays about her garden.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: "[male] My brother doesn't like spicy food. _______ prefers mild dishes.",
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "My friend [female] Emily doesn't enjoy loud music. _______ prefers quiet places.",
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I gave the book to my classmate [female] Anna. I gave it to _______ after class.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: 'My neighbor [male] John plays the piano beautifully. _______ performs every weekend.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "My coworker [male] Mark doesn't work on weekends. _______ prefers to rest.",
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "My friend [female] Sarah doesn't eat meat. _______ is a vegetarian.",
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I saw [female] my aunt at the concert last night. I waved to _______ from the crowd.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: '[male] My brother forgot his keys at home. _______ had to come back to get them.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'My colleague [female] Jane is always on time for meetings. _______ is very punctual.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "My friend [male] Tom doesn't watch TV often. _______ prefers reading.",
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: '[female] My sister enjoys painting in her free time. _______ has a studio at home.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[male] My dad's car is parked outside. _______ car is the blue one.",
    options: ['His', 'He', 'She', 'Her'],
    answer: 0,
    why: OWNER,
  },
  {
    q: "[female] My mom's bag is on the chair. _______ bag is the red one.",
    options: ['Her', 'He', 'She', 'His'],
    answer: 0,
    why: OWNER,
  },
  {
    q: '[male] My brother lives in Canada. _______ is studying engineering there.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'My friend [female] Lisa loves to dance. _______ takes ballet classes every week.',
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[male] My uncle doesn't like cold weather. _______ prefers summer.",
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: "[female] My aunt doesn't drink coffee. _______ always chooses tea instead.",
    options: ['She', 'He', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
  {
    q: 'I borrowed the pen from my classmate [male] John. I borrowed it from _______.',
    options: ['him', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: 'I helped my friend [female] Emily with her homework. I helped _______ after school.',
    options: ['her', 'he', 'she', 'his'],
    answer: 0,
    why: OBJECT,
  },
  {
    q: 'My coworker [male] James always brings his lunch to work. _______ packs it every morning.',
    options: ['He', 'She', 'His', 'Her'],
    answer: 0,
    why: SUBJECT,
  },
];

export default function Quiz({
  onComplete,
  primaryColor,
}: {
  onComplete: (score: number, total: number) => void;
  primaryColor: string;
}) {
  return (
    <MazeQuiz
      questions={questions}
      onComplete={onComplete}
      primaryColor={primaryColor}
      shuffleOptions={true}
    />
  );
}
