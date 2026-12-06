// Question bank for the two "Forms of be" lessons (Golden Baht Casino lessons 1 and 2).
// Every sentence has a time clue (now, today, every day / yesterday, last…, ago), so only
// one form fits even though both present and past forms are offered. The right answer is
// always options[0]; MazeQuiz shuffles them. Lesson 1 gets the is / am / are questions,
// lesson 2 the was / were ones (split by the right answer, below).
import type { QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';

const NOW = 'Now / today / every day → I am · he / she / it is · you / we / they are (ปัจจุบัน)';
const PAST = 'Yesterday / last… / ago → I / he / she / it was · you / we / they were (อดีต)';

const questions: QuizQuestion[] = [
  // present: is / am / are
  { q: 'The dog _______ hungry right now.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  { q: 'My friends _______ at the beach today.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'I _______ very happy today.', options: ['am', 'is', 'are', 'was'], answer: 0, why: NOW },
  { q: 'I _______ ready now. Let\'s go!', options: ['am', 'is', 'are', 'was'], answer: 0, why: NOW },
  { q: 'I _______ a student now.', options: ['am', 'is', 'are', 'was'], answer: 0, why: NOW },
  { q: 'We _______ excited about our trip tomorrow.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'This soup _______ too hot right now.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  { q: 'The children _______ in the garden at the moment.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'The sky _______ clear and blue today.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  { q: 'He _______ in the office now.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  { q: 'You _______ welcome to join us any time.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'My brother _______ ten years old now.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  { q: 'The shops _______ open every day until 10 PM.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'Look! The birds _______ in the tree right now.', options: ['are', 'is', 'was', 'were'], answer: 0, why: NOW },
  { q: 'It _______ very hot in Bangkok today.', options: ['is', 'are', 'was', 'were'], answer: 0, why: NOW },
  // past: was / were
  { q: 'They _______ at the park yesterday afternoon.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'She _______ a teacher before she retired.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'He _______ at home when I called last night.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'The books _______ on the shelf last week.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'You _______ very tired after the long walk yesterday.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'I _______ happy to see you yesterday.', options: ['was', 'were', 'am', 'is'], answer: 0, why: PAST },
  { q: 'I _______ nervous before my exam yesterday.', options: ['was', 'were', 'am', 'is'], answer: 0, why: PAST },
  { q: 'He _______ sick last week.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'We _______ at the concert last night.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'The lights _______ off last night.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'She _______ late for the meeting yesterday morning.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'The cake at the party last Saturday _______ delicious.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'We _______ tired after our trip last weekend.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
  { q: 'Ten years ago, she _______ my best friend at school.', options: ['was', 'were', 'is', 'are'], answer: 0, why: PAST },
  { q: 'My parents _______ in Chiang Mai two years ago.', options: ['were', 'was', 'are', 'is'], answer: 0, why: PAST },
];

export const presentBeQuestions = questions.filter((question) =>
  ['is', 'am', 'are'].includes(question.options[question.answer].toLowerCase()),
);

export const pastBeQuestions = questions.filter((question) =>
  ['was', 'were'].includes(question.options[question.answer].toLowerCase()),
);
