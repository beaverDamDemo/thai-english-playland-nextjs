'use client';

// Days and Months (Pattaya lesson 7): five questions earn moves through the maze. A temporary
// game (status "change" in curriculum.ts) until the lesson gets its own.
// The right answer is always options[0]; MazeQuiz shuffles them. Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

const DAYS = 'Monday → Tuesday → Wednesday → Thursday → Friday → Saturday → Sunday\nจันทร์ → อังคาร → พุธ → พฤหัสบดี → ศุกร์ → เสาร์ → อาทิตย์';
const WEEKEND = 'The weekend = Saturday and Sunday\nสุดสัปดาห์ = วันเสาร์และวันอาทิตย์';
const FIRST_HALF = 'January → February → March → April → May → June\nมกราคม → กุมภาพันธ์ → มีนาคม → เมษายน → พฤษภาคม → มิถุนายน';
const SECOND_HALF = 'July → August → September → October → November → December\nกรกฎาคม → สิงหาคม → กันยายน → ตุลาคม → พฤศจิกายน → ธันวาคม';
const ON = 'on + day: on Monday\nใช้ on กับวัน';
const IN = 'in + month: in May\nใช้ in กับเดือน';

export const rules: QuizRule[] = [
  { form: 'on', uses: 'a day: on Monday (วัน)' },
  { form: 'in', uses: 'a month: in May (เดือน)' },
];

export const questions: QuizQuestion[] = [
  // the names
  { q: 'Today is _______.', thai: 'วันนี้วันจันทร์', options: ['Monday', 'Sunday', 'Friday'], answer: 0, why: DAYS },
  { q: 'I play football on _______.', thai: 'ฉันเล่นฟุตบอลวันพุธ', options: ['Wednesday', 'Tuesday', 'Thursday'], answer: 0, why: DAYS },
  { q: 'The market is open on _______.', thai: 'ตลาดเปิดวันพฤหัสบดี', options: ['Thursday', 'Tuesday', 'Saturday'], answer: 0, why: DAYS },
  { q: 'We have a party on _______.', thai: 'เรามีปาร์ตี้วันศุกร์', options: ['Friday', 'Sunday', 'Monday'], answer: 0, why: DAYS },
  { q: 'My birthday is in _______.', thai: 'วันเกิดของฉันอยู่ในเดือนมีนาคม', options: ['March', 'May', 'August'], answer: 0, why: FIRST_HALF },
  { q: 'It is hot in _______.', thai: 'เดือนเมษายนอากาศร้อน', options: ['April', 'August', 'October'], answer: 0, why: FIRST_HALF },
  { q: 'I go home in _______.', thai: 'ฉันกลับบ้านเดือนกรกฎาคม', options: ['July', 'June', 'January'], answer: 0, why: SECOND_HALF },
  { q: 'It rains a lot in _______.', thai: 'เดือนกันยายนฝนตกมาก', options: ['September', 'November', 'December'], answer: 0, why: SECOND_HALF },
  // the order
  { q: 'The day after Monday is _______.', thai: 'วันถัดจากวันจันทร์คือวันอะไร', options: ['Tuesday', 'Thursday', 'Sunday'], answer: 0, why: DAYS, level: 2 },
  { q: 'The day after Saturday is _______.', thai: 'วันถัดจากวันเสาร์คือวันอะไร', options: ['Sunday', 'Monday', 'Friday'], answer: 0, why: DAYS, level: 2 },
  { q: 'The day before Friday is _______.', thai: 'วันก่อนวันศุกร์คือวันอะไร', options: ['Thursday', 'Saturday', 'Tuesday'], answer: 0, why: DAYS, level: 2 },
  { q: 'The weekend is Saturday and _______.', thai: 'สุดสัปดาห์คือวันเสาร์และวันอะไร', options: ['Sunday', 'Monday', 'Friday'], answer: 0, why: WEEKEND, level: 2 },
  { q: 'The first month of the year is _______.', thai: 'เดือนแรกของปีคือเดือนอะไร', options: ['January', 'June', 'December'], answer: 0, why: FIRST_HALF, level: 2 },
  { q: 'The last month of the year is _______.', thai: 'เดือนสุดท้ายของปีคือเดือนอะไร', options: ['December', 'September', 'January'], answer: 0, why: SECOND_HALF, level: 2 },
  { q: 'The month after May is _______.', thai: 'เดือนถัดจากเดือนพฤษภาคมคือเดือนอะไร', options: ['June', 'July', 'April'], answer: 0, why: FIRST_HALF, level: 2 },
  { q: 'The month before November is _______.', thai: 'เดือนก่อนเดือนพฤศจิกายนคือเดือนอะไร', options: ['October', 'December', 'August'], answer: 0, why: SECOND_HALF, level: 2 },
  { q: 'The shortest month is _______.', thai: 'เดือนที่สั้นที่สุดคือเดือนอะไร', options: ['February', 'March', 'November'], answer: 0, why: `February has 28 or 29 days\nเดือนกุมภาพันธ์มี 28 หรือ 29 วัน`, level: 2 },
  // Thai festivals
  { q: 'Songkran is in _______.', thai: 'สงกรานต์อยู่ในเดือนอะไร', options: ['April', 'August', 'November'], answer: 0, why: 'Songkran: 13–15 April\nสงกรานต์: 13–15 เมษายน', level: 3 },
  { q: 'Mother’s Day in Thailand is in _______.', thai: 'วันแม่ของไทยอยู่ในเดือนอะไร', options: ['August', 'April', 'December'], answer: 0, why: 'Mother’s Day in Thailand: 12 August\nวันแม่: 12 สิงหาคม', level: 3 },
  { q: 'Father’s Day in Thailand is in _______.', thai: 'วันพ่อของไทยอยู่ในเดือนอะไร', options: ['December', 'August', 'October'], answer: 0, why: 'Father’s Day in Thailand: 5 December\nวันพ่อ: 5 ธันวาคม', level: 3 },
  // on / in
  { q: 'I work _______ Monday.', thai: 'ฉันทำงานวันจันทร์', options: ['on', 'in', 'at'], answer: 0, why: ON, level: 3 },
  { q: 'See you _______ Saturday!', thai: 'เจอกันวันเสาร์นะ', options: ['on', 'in', 'at'], answer: 0, why: ON, level: 3 },
  { q: 'School starts _______ May.', thai: 'โรงเรียนเปิดเทอมเดือนพฤษภาคม', options: ['in', 'on', 'at'], answer: 0, why: IN, level: 3 },
  { q: 'Her birthday is _______ October.', thai: 'วันเกิดของเธออยู่ในเดือนตุลาคม', options: ['in', 'on', 'at'], answer: 0, why: IN, level: 3 },
];

export default function Quiz({
  onComplete,
  round,
  primaryColor,
}: {
  onComplete: (score: number, total: number) => void;
  /** Quiz round of this visit (MazePageComponent), for question levels. */
  round?: number;
  primaryColor: string;
}) {
  return (
    <MazeQuiz
      questions={questions}
      onComplete={onComplete}
      primaryColor={primaryColor}
      shuffleOptions
      round={round}
      starterRules
      rules={rules}
    />
  );
}
