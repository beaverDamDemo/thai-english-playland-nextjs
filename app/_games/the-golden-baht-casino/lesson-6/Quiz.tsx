'use client';

// Articles a / an / the (Golden Baht Casino lesson 6): five questions earn credits for the
// article slots. Thai has no articles, so every question has one clear reason: first time
// (a / an), we know which one (the), or things in general (no word). Each question has a
// Thai line and a short "why". The right answer is always options[0]; MazeQuiz shuffles them.
// Also read by the Lesson Content page.
import MazeQuiz, { type QuizQuestion } from '@/app/_games/maze/_components/MazeQuiz';
import type { QuizRule } from '@/app/_games/maze/_components/QuizRules';

/** The "no word" choice: MazeQuiz closes the gap when it is the answer. */
const NONE = '— (no word)';

const A = 'One thing, first time, before a consonant sound (c, p, n, w…) → a\nสิ่งเดียว พูดถึงครั้งแรก เสียงแรกไม่ใช่สระ ใช้ a';
const AN = 'One thing, first time, before a vowel sound (a, e, i, o, u) → an\nสิ่งเดียว พูดถึงครั้งแรก เสียงแรกเป็นสระ (a, e, i, o, u) ใช้ an';
const THE_KNOWN = 'We both know which one (the door of this room) → the\nทั้งคนพูดและคนฟังรู้ว่าอันไหน ใช้ the';
const THE_AGAIN = 'Said before: "a cat … the cat" → the\nพูดถึงไปแล้วครั้งหนึ่ง ครั้งต่อไปใช้ the';
const THE_ONE = 'There is only one (the sun, the moon) → the\nมีอยู่สิ่งเดียว (ดวงอาทิตย์ ดวงจันทร์) ใช้ the';
const NO_WORD = 'Things in general (dogs, coffee, rice, football) → no word\nพูดถึงสิ่งต่าง ๆ โดยทั่วไป ไม่ต้องใส่ a, an, the';

export const rules: QuizRule[] = [
  { form: 'a', uses: 'one thing, first time: a cat, a pen (…หนึ่ง)' },
  { form: 'an', uses: 'the same, before a e i o u: an apple, an egg' },
  { form: 'the', uses: 'we know which one: said before, only one (the sun)' },
  { form: '—', uses: 'no word for things in general: Dogs are…, I drink coffee' },
];

export const questions: QuizQuestion[] = [
  // a
  { q: 'I saw ___ cat in the garden.', thai: 'ฉันเห็นแมวตัวหนึ่งในสวน', options: ['a', 'an', 'the'], answer: 0, why: A },
  { q: 'He wants to buy ___ new phone.', thai: 'เขาอยากซื้อโทรศัพท์เครื่องใหม่', options: ['a', 'an', 'the'], answer: 0, why: A },
  { q: 'I need ___ pen to write this note.', thai: 'ฉันต้องการปากกาสักด้ามเพื่อเขียนโน้ตนี้', options: ['a', 'an', 'the'], answer: 0, why: A },
  { q: 'She is ___ teacher at my school.', thai: 'เธอเป็นครูที่โรงเรียนของฉัน', options: ['a', 'an', NONE], answer: 0, why: A, level: 2 },
  { q: 'She found ___ wallet on the street.', thai: 'เธอเจอกระเป๋าสตางค์ใบหนึ่งบนถนน', options: ['a', 'an', 'the'], answer: 0, why: A },
  { q: 'We stayed in ___ small hotel in Krabi.', thai: 'เราพักที่โรงแรมเล็ก ๆ แห่งหนึ่งในกระบี่', options: ['a', 'an', 'the'], answer: 0, why: A, level: 2 },
  // an
  { q: 'She ate ___ apple after school.', thai: 'เธอกินแอปเปิลหนึ่งลูกหลังเลิกเรียน', options: ['an', 'a', 'the'], answer: 0, why: AN },
  { q: 'Can I have ___ orange, please?', thai: 'ขอส้มหนึ่งลูกได้ไหม', options: ['an', 'a', 'the'], answer: 0, why: AN },
  { q: 'He bought ___ umbrella because it was raining.', thai: 'เขาซื้อร่มหนึ่งคันเพราะฝนตก', options: ['an', 'a', 'the'], answer: 0, why: AN },
  { q: 'I have ___ idea for the project.', thai: 'ฉันมีไอเดียหนึ่งสำหรับโปรเจกต์นี้', options: ['an', 'a', 'the'], answer: 0, why: AN },
  { q: 'He wants to be ___ engineer.', thai: 'เขาอยากเป็นวิศวกร', options: ['an', 'a', NONE], answer: 0, why: AN, level: 2 },
  { q: 'I need ___ egg for the recipe.', thai: 'ฉันต้องใช้ไข่หนึ่งฟองสำหรับสูตรนี้', options: ['an', 'a', 'the'], answer: 0, why: AN },
  { q: 'I saw ___ old man on the bench.', thai: 'ฉันเห็นชายแก่คนหนึ่งนั่งอยู่บนม้านั่ง', options: ['an', 'a', 'the'], answer: 0, why: AN, level: 2 },
  // the
  { q: 'Please close ___ door when you leave.', thai: 'ช่วยปิดประตูตอนออกไปด้วย', options: ['the', 'a', 'an'], answer: 0, why: THE_KNOWN, level: 2 },
  { q: 'Can you turn off ___ TV, please?', thai: 'ช่วยปิดทีวีหน่อยได้ไหม', options: ['the', 'a', 'an'], answer: 0, why: THE_KNOWN, level: 2 },
  { q: 'Please pass ___ salt.', thai: 'ช่วยส่งเกลือให้หน่อย', options: ['the', 'a', NONE], answer: 0, why: THE_KNOWN, level: 2 },
  { q: 'Excuse me, where is ___ toilet?', thai: 'ขอโทษค่ะ ห้องน้ำอยู่ที่ไหน', options: ['the', 'a', 'an'], answer: 0, why: THE_KNOWN, level: 2 },
  { q: '___ water in this bottle is cold.', thai: 'น้ำในขวดนี้เย็น', options: ['the', 'a', NONE], answer: 0, why: THE_KNOWN, level: 2 },
  { q: 'I have a cat. ___ cat is black.', thai: 'ฉันมีแมวตัวหนึ่ง แมวตัวนั้นสีดำ', options: ['the', 'a', 'an'], answer: 0, why: THE_AGAIN, level: 3 },
  { q: 'I bought a shirt and a hat. ___ hat is red.', thai: 'ฉันซื้อเสื้อเชิ้ตกับหมวก หมวกใบนั้นสีแดง', options: ['the', 'a', 'an'], answer: 0, why: THE_AGAIN, level: 3 },
  { q: '___ sun is very hot today.', thai: 'วันนี้แดดร้อนมาก', options: ['the', 'a', 'an'], answer: 0, why: THE_ONE, level: 2 },
  { q: '___ moon looks beautiful tonight.', thai: 'คืนนี้พระจันทร์สวย', options: ['the', 'a', NONE], answer: 0, why: THE_ONE, level: 2 },
  // no word
  { q: '___ dogs are friendly pets.', thai: 'สุนัขเป็นสัตว์เลี้ยงที่เป็นมิตร', options: [NONE, 'the', 'a'], answer: 0, why: NO_WORD, level: 3 },
  { q: 'She drinks ___ coffee every morning.', thai: 'เธอดื่มกาแฟทุกเช้า', options: [NONE, 'a', 'the'], answer: 0, why: NO_WORD, level: 3 },
  { q: 'He wants ___ orange juice, not water.', thai: 'เขาอยากได้น้ำส้ม ไม่ใช่น้ำเปล่า', options: [NONE, 'an', 'the'], answer: 0, why: NO_WORD, level: 3 },
  { q: 'Thai people eat ___ rice every day.', thai: 'คนไทยกินข้าวทุกวัน', options: [NONE, 'a', 'the'], answer: 0, why: NO_WORD, level: 3 },
  { q: 'My brother likes ___ football.', thai: 'น้องชายของฉันชอบฟุตบอล', options: [NONE, 'a', 'the'], answer: 0, why: NO_WORD, level: 3 },
];

export default function Quiz({
  onComplete,
  round,
  primaryColor = '#9C27B0',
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
      rewardUse="to spin the article slots"
    />
  );
}
