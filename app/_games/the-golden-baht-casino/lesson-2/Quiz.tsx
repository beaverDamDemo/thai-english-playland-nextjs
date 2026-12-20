'use client';

// Have / Has (Golden Baht Casino lesson 2): five questions earn credits for the poker table.
// Every question has exactly one right answer, a Thai line and a short "why". The right
// answer is always options[0]; MazeQuiz shuffles them. Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

const HAVE = 'I / you / we / they → have\nใช้ have กับ I, you, we, they';
const HAS = 'He / she / it (one person or one thing) → has\nใช้ has กับ he, she, it (คนเดียวหรือสิ่งเดียว)';
const TWO = 'Two or more people or things = they → have\nสองคนหรือสองสิ่งขึ้นไป = they จึงใช้ have';
const AFTER_DO = "After do / does / don't / doesn't → always have, never has\nหลัง do, does, don't, doesn't ใช้ have เสมอ ไม่ใช้ has";
const DO_Q = 'I / you / we / they → Do … have …?\nถามกับ I, you, we, they ขึ้นต้นด้วย Do';
const DOES_Q = 'He / she / it → Does … have …?\nถามกับ he, she, it ขึ้นต้นด้วย Does';

export const rules: QuizRule[] = [
  { form: 'have', uses: 'I · you · we · they · two people (มี)' },
  { form: 'has', uses: 'he · she · it · one person or thing (มี)' },
  { form: 'do / does', uses: "Does he have…? · She doesn't have… → have" },
];

export const questions: QuizQuestion[] = [
  // I / you / we / they → have
  { q: 'I _______ a cat.', thai: 'ฉันมีแมวหนึ่งตัว', options: ['have', 'has', 'am'], answer: 0, why: HAVE },
  { q: 'I _______ two brothers.', thai: 'ฉันมีพี่ชายสองคน', options: ['have', 'has', 'am'], answer: 0, why: HAVE },
  { q: 'You _______ a nice smile.', thai: 'คุณมีรอยยิ้มที่สวย', options: ['have', 'has', 'are'], answer: 0, why: HAVE },
  { q: 'We _______ a big house.', thai: 'เรามีบ้านหลังใหญ่', options: ['have', 'has', 'are'], answer: 0, why: HAVE },
  { q: 'We _______ a meeting at 3 PM.', thai: 'เรามีประชุมตอนบ่ายสามโมง', options: ['have', 'has', 'are'], answer: 0, why: HAVE },
  { q: 'They _______ two children.', thai: 'พวกเขามีลูกสองคน', options: ['have', 'has', 'are'], answer: 0, why: HAVE },
  { q: 'They _______ a small apartment in the city.', thai: 'พวกเขามีอพาร์ตเมนต์เล็ก ๆ ในเมือง', options: ['have', 'has', 'are'], answer: 0, why: HAVE },
  // two people → have
  { q: 'My parents _______ a garden.', thai: 'พ่อแม่ของฉันมีสวน', options: ['have', 'has', 'are'], answer: 0, why: TWO, level: 2 },
  { q: 'My brother and I _______ the same birthday.', thai: 'ฉันกับพี่ชายมีวันเกิดวันเดียวกัน', options: ['have', 'has', 'am'], answer: 0, why: TWO, level: 2 },
  { q: 'Tom and Anna _______ a small car.', thai: 'ทอมกับแอนนามีรถคันเล็ก', options: ['have', 'has', 'are'], answer: 0, why: TWO, level: 2 },
  // he / she / it → has
  { q: 'She _______ a new phone.', thai: 'เธอมีโทรศัพท์เครื่องใหม่', options: ['has', 'have', 'is'], answer: 0, why: HAS },
  { q: 'He _______ a blue backpack.', thai: 'เขามีกระเป๋าเป้สีน้ำเงิน', options: ['has', 'have', 'is'], answer: 0, why: HAS },
  { q: 'She _______ three cats at home.', thai: 'เธอมีแมวสามตัวที่บ้าน', options: ['has', 'have', 'is'], answer: 0, why: HAS },
  { q: 'She _______ a cold, so she stays home.', thai: 'เธอเป็นหวัด เลยอยู่บ้าน', options: ['has', 'have', 'is'], answer: 0, why: HAS },
  { q: 'He _______ a new job. He starts on Monday.', thai: 'เขามีงานใหม่ เขาเริ่มงานวันจันทร์', options: ['has', 'have', 'is'], answer: 0, why: HAS },
  { q: 'My sister _______ long hair.', thai: 'น้องสาวของฉันมีผมยาว', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'My grandfather _______ white hair.', thai: 'คุณตาของฉันมีผมสีขาว', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'The teacher _______ many books.', thai: 'คุณครูมีหนังสือหลายเล่ม', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'The dog _______ a red collar.', thai: 'สุนัขมีปลอกคอสีแดง', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'This room _______ two windows.', thai: 'ห้องนี้มีหน้าต่างสองบาน', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'The table _______ four legs.', thai: 'โต๊ะตัวนี้มีสี่ขา', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  { q: 'The shop _______ many toys for children.', thai: 'ร้านนี้มีของเล่นมากมายสำหรับเด็ก', options: ['has', 'have', 'is'], answer: 0, why: HAS, level: 2 },
  // after do / does / don't / doesn't → have
  { q: 'Do you _______ a pen?', thai: 'คุณมีปากกาไหม', options: ['have', 'has', 'are'], answer: 0, why: AFTER_DO, level: 3 },
  { q: 'Do they _______ any questions?', thai: 'พวกเขามีคำถามไหม', options: ['have', 'has', 'are'], answer: 0, why: AFTER_DO, level: 3 },
  { q: 'Does he _______ a car?', thai: 'เขามีรถไหม', options: ['have', 'has', 'is'], answer: 0, why: AFTER_DO, level: 3 },
  { q: 'Does your sister _______ a job?', thai: 'น้องสาวของคุณมีงานทำไหม', options: ['have', 'has', 'is'], answer: 0, why: AFTER_DO, level: 3 },
  { q: "I don't _______ a bicycle.", thai: 'ฉันไม่มีจักรยาน', options: ['have', 'has', 'am'], answer: 0, why: AFTER_DO, level: 3 },
  { q: "She doesn't _______ a passport.", thai: 'เธอไม่มีหนังสือเดินทาง', options: ['have', 'has', 'is'], answer: 0, why: AFTER_DO, level: 3 },
  { q: "He doesn't _______ a car. He takes the bus.", thai: 'เขาไม่มีรถ เขานั่งรถเมล์', options: ['have', 'has', 'is'], answer: 0, why: AFTER_DO, level: 3 },
  // Do or Does?
  { q: '_______ you have a map?', thai: 'คุณมีแผนที่ไหม', options: ['Do', 'Does', 'Are'], answer: 0, why: DO_Q, level: 3 },
  { q: '_______ they have a dog?', thai: 'พวกเขามีสุนัขไหม', options: ['Do', 'Does', 'Are'], answer: 0, why: DO_Q, level: 3 },
  { q: '_______ she have a brother?', thai: 'เธอมีพี่ชายไหม', options: ['Does', 'Do', 'Is'], answer: 0, why: DOES_Q, level: 3 },
  { q: '_______ the hotel have a pool?', thai: 'โรงแรมนี้มีสระว่ายน้ำไหม', options: ['Does', 'Do', 'Is'], answer: 0, why: DOES_Q, level: 3 },
];

export default function Quiz({
  onComplete,
  round,
  primaryColor = '#4CAF50',
}: {
  onComplete: (score: number, total: number) => void;
  /** Quiz round of this visit (MazePageComponent), for question levels. */
  round?: number;
  primaryColor?: string;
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
      rewardWord="credit"
      rewardUse="to draw cards"
    />
  );
}
