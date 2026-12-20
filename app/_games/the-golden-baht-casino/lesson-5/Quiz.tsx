'use client';

// This / That / These / Those (Golden Baht Casino lesson 5): five questions earn credits for
// the slot machine. The clue line says where the thing is (near me / far away) and shows
// one or two of it; the sentence stays short so it reads well aloud. Each question has a
// Thai line and a short "why". The right answer is always options[0]; MazeQuiz shuffles them.
// Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

const THIS = 'One thing, near me → this\nหนึ่งสิ่ง อยู่ใกล้ = this (นี้)';
const THAT = 'One thing, far away → that\nหนึ่งสิ่ง อยู่ไกล = that (นั้น)';
const THESE = 'Two or more, near me → these\nหลายสิ่ง อยู่ใกล้ = these (เหล่านี้)';
const THOSE = 'Two or more, far away → those\nหลายสิ่ง อยู่ไกล = those (เหล่านั้น)';

export const rules: QuizRule[] = [
  { form: 'this', uses: 'one · near me (นี้)' },
  { form: 'that', uses: 'one · far away (นั้น)' },
  { form: 'these', uses: 'two or more · near me (เหล่านี้)' },
  { form: 'those', uses: 'two or more · far away (เหล่านั้น)' },
];

export const questions: QuizQuestion[] = [
  // one, near → this
  { q: '_______ is my book.', clue: '📕 in my hand', thai: 'นี่คือหนังสือของฉัน', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: '_______ cup is hot.', clue: '☕ in my hand', thai: 'แก้วนี้ร้อน', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: '_______ sandwich is for you.', clue: '🥪 on my plate', thai: 'แซนด์วิชนี้สำหรับคุณ', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: '_______ chair is broken.', clue: '🪑 next to me', thai: 'เก้าอี้ตัวนี้พัง', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: '_______ is my friend Nok.', clue: '🧍 next to me', thai: 'นี่คือนก เพื่อนของฉัน', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: '_______ soup is very spicy!', clue: '🍜 on my table', thai: 'ซุปนี้เผ็ดมาก', options: ['This', 'These', 'That'], answer: 0, why: THIS },
  { q: 'How much is _______ shirt?', clue: '👕 in my hand', thai: 'เสื้อตัวนี้ราคาเท่าไร', options: ['this', 'these', 'that'], answer: 0, why: THIS, level: 3 },
  { q: 'Is _______ your bag?', clue: '👜 in my hand', thai: 'นี่กระเป๋าของคุณใช่ไหม', options: ['this', 'these', 'that'], answer: 0, why: THIS, level: 3 },
  // one, far → that
  { q: '_______ is your house.', clue: '🏠 over there', thai: 'นั่นคือบ้านของคุณ', options: ['That', 'Those', 'This'], answer: 0, why: THAT },
  { q: '_______ car is blue.', clue: '🚗 far away', thai: 'รถคันนั้นสีฟ้า', options: ['That', 'Those', 'This'], answer: 0, why: THAT },
  { q: '_______ mountain is very high.', clue: '⛰️ far away', thai: 'ภูเขาลูกนั้นสูงมาก', options: ['That', 'Those', 'This'], answer: 0, why: THAT },
  { q: '_______ temple is very old.', clue: '🛕 across the river', thai: 'วัดนั้นเก่ามาก', options: ['That', 'Those', 'This'], answer: 0, why: THAT },
  { q: '_______ window is open.', clue: '🪟 far away', thai: 'หน้าต่างบานนั้นเปิดอยู่', options: ['That', 'Those', 'This'], answer: 0, why: THAT },
  { q: 'Who is _______ man?', clue: '🧍 across the street', thai: 'ผู้ชายคนนั้นคือใคร', options: ['that', 'those', 'this'], answer: 0, why: THAT, level: 3 },
  // two or more, near → these
  { q: '_______ are my keys.', clue: '🔑🔑 in my hand', thai: 'นี่คือกุญแจของฉัน', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 3 },
  { q: '_______ pens are new.', clue: '🖊️🖊️ on my desk', thai: 'ปากกาเหล่านี้เป็นของใหม่', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 2 },
  { q: '_______ cookies are for you.', clue: '🍪🍪 in my hand', thai: 'คุกกี้เหล่านี้สำหรับคุณ', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 2 },
  { q: '_______ shoes are dirty.', clue: '👟👟 on my feet', thai: 'รองเท้าคู่นี้สกปรก', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 2 },
  { q: '_______ chairs are comfortable.', clue: '🪑🪑 next to me', thai: 'เก้าอี้เหล่านี้นั่งสบาย', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 2 },
  { q: '_______ mangoes are sweet.', clue: '🥭🥭 in my basket', thai: 'มะม่วงเหล่านี้หวาน', options: ['These', 'This', 'Those'], answer: 0, why: THESE, level: 2 },
  // two or more, far → those
  { q: '_______ people are waiting.', clue: '🧍🧍 across the street', thai: 'คนเหล่านั้นกำลังรออยู่', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 2 },
  { q: '_______ houses are old.', clue: '🏠🏠 far away', thai: 'บ้านเหล่านั้นเก่า', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 2 },
  { q: '_______ trees are tall.', clue: '🌳🌳 far away', thai: 'ต้นไม้เหล่านั้นสูง', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 2 },
  { q: '_______ plates are clean.', clue: '🍽️🍽️ on the far table', thai: 'จานเหล่านั้นสะอาด', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 2 },
  { q: '_______ birds are loud.', clue: '🐦🐦 up in a far tree', thai: 'นกเหล่านั้นส่งเสียงดัง', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 2 },
  { q: '_______ are my friends.', clue: '🧍🧍 across the street', thai: 'นั่นคือเพื่อน ๆ ของฉัน', options: ['Those', 'That', 'These'], answer: 0, why: THOSE, level: 3 },
  { q: 'Are _______ your children?', clue: '👧👦 over there', thai: 'เด็ก ๆ พวกนั้นเป็นลูกของคุณใช่ไหม', options: ['those', 'that', 'these'], answer: 0, why: THOSE, level: 3 },
  { q: 'How much are _______ mangoes?', clue: '🥭🥭 on a stall over there', thai: 'มะม่วงพวกนั้นราคาเท่าไร', options: ['those', 'that', 'these'], answer: 0, why: THOSE, level: 3 },
];

export default function Quiz({
  onComplete,
  round,
  primaryColor = '#1D3557',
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
      rewardUse="to spin the slot machine"
    />
  );
}
