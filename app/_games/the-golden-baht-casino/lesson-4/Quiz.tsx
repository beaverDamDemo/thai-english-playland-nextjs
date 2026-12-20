'use client';

// There is / There are (Golden Baht Casino lesson 4): five questions earn credits for the
// roulette. Thai มี means both "have" and "there is", so has / have is the usual wrong
// choice. Each question has a Thai line and a short "why". The right answer is always
// options[0]; MazeQuiz shuffles them. Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

const IS = 'One thing → There is\nมีหนึ่งสิ่ง ใช้ There is';
const UNCOUNT = 'Water, milk, rice, money (we cannot count them) → There is\nน้ำ นม ข้าว เงิน (นับเป็นชิ้นไม่ได้) ใช้ There is';
const ARE = 'Two or more things → There are\nมีสองสิ่งขึ้นไป ใช้ There are';
const NOT_IS = "One thing, or water / milk / sugar + any → There isn't\nไม่มี (หนึ่งสิ่ง หรือ น้ำ นม น้ำตาล) ใช้ There isn't … any";
const NOT_ARE = "Two or more + any → There aren't\nไม่มี (สองสิ่งขึ้นไป) ใช้ There aren't … any";
const NO = 'With "no" the verb stays positive: There is no… / There are no…\nมีคำว่า no แล้ว ไม่ต้องใส่ not อีก: There is no… / There are no…';
const IS_Q = 'One thing → Is there …?\nถามว่ามีหนึ่งสิ่งไหม ใช้ Is there …?';
const ARE_Q = 'Two or more → Are there …?\nถามว่ามีหลายสิ่งไหม ใช้ Are there …?';

export const rules: QuizRule[] = [
  { form: 'there is', uses: 'one thing · water, milk, rice, money (มี…หนึ่ง)' },
  { form: 'there are', uses: 'two or more things (มีหลาย…)' },
  { form: '✗ there has', uses: 'มี in a place → There is / There are, never "There has"' },
];

export const questions: QuizQuestion[] = [
  // one thing → there is
  { q: 'There _______ a cat on the sofa.', thai: 'มีแมวอยู่บนโซฟา', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a book on the table.', thai: 'มีหนังสืออยู่บนโต๊ะ', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a dog in the garden.', thai: 'มีสุนัขอยู่ในสวน', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a red car outside the house.', thai: 'มีรถสีแดงจอดอยู่หน้าบ้าน', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a problem with the computer.', thai: 'คอมพิวเตอร์มีปัญหา', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a phone on the desk.', thai: 'มีโทรศัพท์อยู่บนโต๊ะทำงาน', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a letter for you.', thai: 'มีจดหมายถึงคุณ', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ a 7-Eleven near my house.', thai: 'มีร้านเซเว่นอยู่ใกล้บ้านฉัน', options: ['is', 'are', 'has'], answer: 0, why: IS },
  { q: 'There _______ some water in the bottle.', thai: 'มีน้ำอยู่ในขวดนิดหน่อย', options: ['is', 'are', 'has'], answer: 0, why: UNCOUNT, level: 2 },
  { q: 'There _______ a lot of rice in the pot.', thai: 'มีข้าวในหม้อเยอะมาก', options: ['is', 'are', 'has'], answer: 0, why: UNCOUNT, level: 2 },
  // two or more → there are
  { q: 'There _______ two apples in the bowl.', thai: 'มีแอปเปิลสองลูกอยู่ในชาม', options: ['are', 'is', 'have'], answer: 0, why: ARE },
  { q: 'There _______ three chairs in the room.', thai: 'มีเก้าอี้สามตัวอยู่ในห้อง', options: ['are', 'is', 'have'], answer: 0, why: ARE },
  { q: 'There _______ many students in class today.', thai: 'วันนี้มีนักเรียนในห้องเยอะ', options: ['are', 'is', 'have'], answer: 0, why: ARE, level: 2 },
  { q: 'There _______ two windows in my bedroom.', thai: 'ห้องนอนของฉันมีหน้าต่างสองบาน', options: ['are', 'is', 'have'], answer: 0, why: ARE },
  { q: 'There _______ five books in the bag.', thai: 'มีหนังสือห้าเล่มอยู่ในกระเป๋า', options: ['are', 'is', 'have'], answer: 0, why: ARE },
  { q: 'There _______ many trees in the park.', thai: 'ในสวนสาธารณะมีต้นไม้เยอะ', options: ['are', 'is', 'have'], answer: 0, why: ARE, level: 2 },
  { q: 'There _______ two people at the door.', thai: 'มีคนสองคนอยู่ที่ประตู', options: ['are', 'is', 'have'], answer: 0, why: ARE },
  { q: 'There _______ a lot of tourists in Phuket.', thai: 'ที่ภูเก็ตมีนักท่องเที่ยวเยอะ', options: ['are', 'is', 'have'], answer: 0, why: ARE, level: 2 },
  // not … any → isn't / aren't
  { q: 'There _______ any milk in the fridge.', thai: 'ไม่มีนมในตู้เย็นเลย', options: ["isn't", "aren't", 'is'], answer: 0, why: NOT_IS, level: 3 },
  { q: 'There _______ any sugar left.', thai: 'ไม่มีน้ำตาลเหลือแล้ว', options: ["isn't", "aren't", 'is'], answer: 0, why: NOT_IS, level: 3 },
  { q: 'The cookie jar is empty. There _______ any cookies.', thai: 'โหลคุกกี้ว่างเปล่า ไม่มีคุกกี้เลย', options: ["aren't", "isn't", 'are'], answer: 0, why: NOT_ARE, level: 3 },
  { q: 'There _______ any buses after midnight.', thai: 'หลังเที่ยงคืนไม่มีรถเมล์', options: ["aren't", "isn't", 'are'], answer: 0, why: NOT_ARE, level: 3 },
  // no → the verb stays positive
  { q: 'There _______ no chairs in the hall.', thai: 'ในห้องโถงไม่มีเก้าอี้เลย', options: ['are', "aren't", 'is'], answer: 0, why: NO, level: 3 },
  { q: 'There _______ no money in my wallet.', thai: 'ในกระเป๋าสตางค์ของฉันไม่มีเงินเลย', options: ['is', "isn't", 'are'], answer: 0, why: NO, level: 3 },
  // questions → Is there / Are there …?
  { q: '_______ there a bank near here?', thai: 'แถวนี้มีธนาคารไหม', options: ['Is', 'Are', 'Has'], answer: 0, why: IS_Q, level: 3 },
  { q: '_______ there a toilet on this floor?', thai: 'ชั้นนี้มีห้องน้ำไหม', options: ['Is', 'Are', 'Has'], answer: 0, why: IS_Q, level: 3 },
  { q: '_______ there any eggs in the box?', thai: 'ในกล่องมีไข่ไหม', options: ['Are', 'Is', 'Have'], answer: 0, why: ARE_Q, level: 3 },
  { q: '_______ there many people at the beach?', thai: 'ที่ชายหาดมีคนเยอะไหม', options: ['Are', 'Is', 'Have'], answer: 0, why: ARE_Q, level: 3 },
];

export default function Quiz({
  onComplete,
  round,
  primaryColor = '#E63946',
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
      rewardUse="to spin the roulette"
    />
  );
}
