'use client';

// Was / Were (Golden Baht Casino lesson 3): five questions earn moves through the maze.
// Every sentence has a time word (yesterday, last…, ago / now, today), so only one form fits
// even though past and present forms are both offered. Each question has a Thai line and a
// short "why". The right answer is always options[0]; MazeQuiz shuffles them.
// Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

const WAS = 'Past (yesterday, last…, ago) + I / he / she / it → was\nอดีต (yesterday, last…, ago) กับ I, he, she, it ใช้ was';
const WERE = 'Past (yesterday, last…, ago) + you / we / they → were\nอดีต (yesterday, last…, ago) กับ you, we, they ใช้ were';
const TWO = 'Two or more people or things = they → were\nสองคนหรือสองสิ่งขึ้นไป = they จึงใช้ were';
const YOU = 'You → were, even for one person\nyou ใช้ were เสมอ แม้จะหมายถึงคนเดียว';
const NOT_WAS = "Past + I / he / she / it → wasn't (was not)\nอดีต + ไม่ กับ I, he, she, it ใช้ wasn't";
const NOT_WERE = "Past + you / we / they → weren't (were not)\nอดีต + ไม่ กับ you, we, they ใช้ weren't";
const NOW = 'Now / today → I am · he / she / it is · you / we / they are\nตอนนี้ / วันนี้ ใช้ am, is, are (ไม่ใช่ was, were)';

export const rules: QuizRule[] = [
  { form: 'was', uses: 'I · he · she · it — yesterday, last…, ago (อดีต)' },
  { form: 'were', uses: 'you · we · they — yesterday, last…, ago (อดีต)' },
  { form: 'am / is / are', uses: 'now · today · every day (ปัจจุบัน)' },
];

export const questions: QuizQuestion[] = [
  // past, one → was
  { q: 'I _______ happy to see you yesterday.', thai: 'เมื่อวานฉันดีใจที่ได้เจอคุณ', options: ['was', 'were', 'am'], answer: 0, why: WAS },
  { q: 'I _______ nervous before my exam yesterday.', thai: 'เมื่อวานฉันตื่นเต้นก่อนสอบ', options: ['was', 'were', 'am'], answer: 0, why: WAS },
  { q: 'He _______ sick last week.', thai: 'สัปดาห์ที่แล้วเขาป่วย', options: ['was', 'were', 'is'], answer: 0, why: WAS },
  { q: 'He _______ at home when I called last night.', thai: 'เมื่อคืนตอนที่ฉันโทรไป เขาอยู่บ้าน', options: ['was', 'were', 'is'], answer: 0, why: WAS },
  { q: 'She _______ late for the meeting yesterday morning.', thai: 'เมื่อวานตอนเช้าเธอมาประชุมสาย', options: ['was', 'were', 'is'], answer: 0, why: WAS },
  { q: 'Ten years ago, she _______ my best friend at school.', thai: 'สิบปีก่อน เธอเป็นเพื่อนสนิทของฉันที่โรงเรียน', options: ['was', 'were', 'is'], answer: 0, why: WAS },
  { q: 'The cake at the party last Saturday _______ delicious.', thai: 'เค้กในงานปาร์ตี้เมื่อวันเสาร์ที่แล้วอร่อยมาก', options: ['was', 'were', 'is'], answer: 0, why: WAS, level: 2 },
  { q: 'It _______ very hot in Bangkok yesterday.', thai: 'เมื่อวานที่กรุงเทพฯ ร้อนมาก', options: ['was', 'were', 'is'], answer: 0, why: WAS },
  { q: 'My phone _______ on the table an hour ago.', thai: 'เมื่อชั่วโมงที่แล้วโทรศัพท์ของฉันอยู่บนโต๊ะ', options: ['was', 'were', 'is'], answer: 0, why: WAS, level: 2 },
  // past, many → were
  { q: 'They _______ at the park yesterday afternoon.', thai: 'เมื่อวานตอนบ่ายพวกเขาอยู่ที่สวนสาธารณะ', options: ['were', 'was', 'are'], answer: 0, why: WERE },
  { q: 'We _______ at the concert last night.', thai: 'เมื่อคืนเราอยู่ที่คอนเสิร์ต', options: ['were', 'was', 'are'], answer: 0, why: WERE },
  { q: 'We _______ tired after our trip last weekend.', thai: 'เราเหนื่อยหลังจากไปเที่ยวเมื่อสุดสัปดาห์ที่แล้ว', options: ['were', 'was', 'are'], answer: 0, why: WERE },
  { q: 'You _______ very tired after the long walk yesterday.', thai: 'เมื่อวานคุณเหนื่อยมากหลังจากเดินมาไกล', options: ['were', 'was', 'are'], answer: 0, why: YOU },
  { q: 'The books _______ on the shelf last week.', thai: 'สัปดาห์ที่แล้วหนังสืออยู่บนชั้น', options: ['were', 'was', 'are'], answer: 0, why: TWO, level: 2 },
  { q: 'The lights _______ off last night.', thai: 'เมื่อคืนไฟปิดอยู่', options: ['were', 'was', 'are'], answer: 0, why: TWO, level: 2 },
  { q: 'My parents _______ in Chiang Mai two years ago.', thai: 'สองปีก่อนพ่อแม่ของฉันอยู่ที่เชียงใหม่', options: ['were', 'was', 'are'], answer: 0, why: TWO, level: 2 },
  { q: 'Tom and I _______ at the same school ten years ago.', thai: 'สิบปีก่อนทอมกับฉันเรียนโรงเรียนเดียวกัน', options: ['were', 'was', 'are'], answer: 0, why: TWO, level: 2 },
  // past, not → wasn't / weren't
  { q: "I _______ at work yesterday. I was sick.", thai: 'เมื่อวานฉันไม่ได้ไปทำงาน ฉันป่วย', options: ["wasn't", "weren't", "am not"], answer: 0, why: NOT_WAS, level: 3 },
  { q: 'The film last night _______ very good.', thai: 'หนังเมื่อคืนไม่ค่อยสนุก', options: ["wasn't", "weren't", "isn't"], answer: 0, why: NOT_WAS, level: 3 },
  { q: 'They _______ at home last night.', thai: 'เมื่อคืนพวกเขาไม่อยู่บ้าน', options: ["weren't", "wasn't", "aren't"], answer: 0, why: NOT_WERE, level: 3 },
  // past questions → Was / Were …?
  { q: '_______ you at the party last night?', thai: 'เมื่อคืนคุณอยู่ที่งานปาร์ตี้ไหม', options: ['Were', 'Was', 'Are'], answer: 0, why: YOU, level: 3 },
  { q: '_______ he at school yesterday?', thai: 'เมื่อวานเขาอยู่ที่โรงเรียนไหม', options: ['Was', 'Were', 'Is'], answer: 0, why: WAS, level: 3 },
  { q: '_______ the shops open last Sunday?', thai: 'วันอาทิตย์ที่แล้วร้านค้าเปิดไหม', options: ['Were', 'Was', 'Are'], answer: 0, why: TWO, level: 3 },
  // now → am / is / are (read the time word!)
  { q: 'I _______ very happy today.', thai: 'วันนี้ฉันมีความสุขมาก', options: ['am', 'was', 'were'], answer: 0, why: NOW, level: 2 },
  { q: 'He _______ in the office now.', thai: 'ตอนนี้เขาอยู่ที่ออฟฟิศ', options: ['is', 'was', 'were'], answer: 0, why: NOW, level: 2 },
  { q: 'It _______ very hot in Bangkok today.', thai: 'วันนี้ที่กรุงเทพฯ ร้อนมาก', options: ['is', 'was', 'are'], answer: 0, why: NOW, level: 2 },
  { q: 'My brother _______ ten years old now.', thai: 'ตอนนี้น้องชายของฉันอายุสิบขวบ', options: ['is', 'was', 'are'], answer: 0, why: NOW, level: 2 },
  { q: 'The children _______ in the garden right now.', thai: 'ตอนนี้เด็ก ๆ อยู่ในสวน', options: ['are', 'were', 'was'], answer: 0, why: NOW, level: 2 },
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
