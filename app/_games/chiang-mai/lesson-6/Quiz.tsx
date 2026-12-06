// Chiang Mai lesson 6: Telling Time
'use client';

import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import QuizRules, { type QuizRule } from '@/app/_games/maze/_components/QuizRules';

// Three skills: AM / PM ↔ the 24-hour clock, parts of the day, and saying clock times
// (o'clock, quarter past, half past, quarter to). The right answer is always options[0];
// MazeQuiz shuffles them.
const AM = 'AM is before noon: the hour stays the same (8 AM = 08:00) · AM = ช่วงก่อนเที่ยง';
const PM = 'PM is after noon: add 12 (7 PM = 19:00) · PM = ช่วงหลังเที่ยง บวก 12';
const FROM_24 = 'Over 12 on the 24-hour clock: take away 12 and say PM (15:00 = 3 PM)';
const NOON = '12:00 = noon = 12 PM (เที่ยงวัน) · 00:00 = midnight = 12 AM (เที่ยงคืน)';
const PARTS = 'morning: before 12:00 · afternoon: 12:00–about 17:00 · evening: about 17:00–21:00 · night: when we sleep';
const AT_NIGHT = 'We say "in the morning / afternoon / evening", but "at night" (ตอนกลางคืน)';
const CLOCK = ":00 → o'clock · :15 → quarter past · :30 → half past · :45 → quarter to (the next hour)";

export const questions: QuizQuestion[] = [
  // AM / PM → 24-hour clock
  { q: '7 AM is _______ on the 24-hour clock.', options: ['07:00', '19:00', '17:00', '09:00'], answer: 0, why: AM },
  { q: '7 PM is _______ on the 24-hour clock.', options: ['19:00', '07:00', '17:00', '21:00'], answer: 0, why: PM },
  { q: '3 PM is _______ on the 24-hour clock.', options: ['15:00', '03:00', '13:00', '18:00'], answer: 0, why: PM },
  { q: '9 PM is _______ on the 24-hour clock.', options: ['21:00', '09:00', '19:00', '23:00'], answer: 0, why: PM },
  // 24-hour clock → AM / PM
  { q: 'The train leaves at 15:00. That is _______.', options: ['3 PM', '3 AM', '5 PM', '1 PM'], answer: 0, why: FROM_24 },
  { q: 'The film starts at 20:00. That is _______.', options: ['8 PM', '8 AM', '10 PM', '2 PM'], answer: 0, why: FROM_24 },
  { q: 'The shop opens at 08:00. That is _______.', options: ['8 AM', '8 PM', '6 PM', '10 AM'], answer: 0, why: AM },
  // noon and midnight
  { q: 'Noon (12 PM) is _______ on the 24-hour clock.', options: ['12:00', '00:00', '14:00'], answer: 0, why: NOON },
  { q: 'Midnight (12 AM) is _______ on the 24-hour clock.', options: ['00:00', '12:00', '14:00'], answer: 0, why: NOON },
  { q: 'We eat lunch at 12:00. We eat lunch at _______.', options: ['noon', 'midnight', 'night', '12 AM'], answer: 0, why: NOON },
  // parts of the day
  { q: 'The sun comes up and we eat breakfast. It is the _______.', options: ['morning', 'afternoon', 'evening', 'night'], answer: 0, why: PARTS },
  { q: '2 PM is in the _______.', options: ['afternoon', 'morning', 'evening', 'night'], answer: 0, why: PARTS },
  { q: '6:30 AM is in the _______.', options: ['morning', 'afternoon', 'evening', 'night'], answer: 0, why: PARTS },
  { q: 'We have dinner at 7 PM, in the _______.', options: ['evening', 'morning', 'afternoon', 'noon'], answer: 0, why: PARTS },
  { q: 'We sleep _______.', options: ['at night', 'in night', 'at the evening', 'in noon'], answer: 0, why: AT_NIGHT },
  { q: 'I do my homework _______, at 4 PM.', options: ['in the afternoon', 'at the afternoon', 'in the night', 'at morning'], answer: 0, why: AT_NIGHT },
  // saying clock times
  { q: "11:00 is eleven _______.", options: ["o'clock", 'half', 'quarter', 'past'], answer: 0, why: CLOCK },
  { q: '7:30 is _______.', options: ['half past seven', 'half past eight', 'quarter past seven', 'quarter to seven'], answer: 0, why: CLOCK },
  { q: '9:15 is _______.', options: ['quarter past nine', 'quarter to nine', 'half past nine', 'quarter past ten'], answer: 0, why: CLOCK },
  { q: '4:45 is _______.', options: ['quarter to five', 'quarter to four', 'quarter past four', 'half past four'], answer: 0, why: CLOCK },
];

const RULES: QuizRule[] = [
  { form: 'AM / PM', uses: 'AM before noon · PM after noon (add 12: 7 PM = 19:00)' },
  { form: 'noon / midnight', uses: '12:00 / 00:00' },
  { form: 'in the … / at night', uses: 'in the morning, afternoon, evening · at night' },
  { form: 'past / to', uses: ":15 quarter past · :30 half past · :45 quarter to" },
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
