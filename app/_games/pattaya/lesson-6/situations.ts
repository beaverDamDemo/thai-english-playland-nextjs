// English content for Tuk-Tuk Ride (Pattaya lesson 6, "will / going to").
// Both forms are grammatical, so every situation says clearly why it is one or the other.
// Also read by the Lesson Content page.

import type { Text } from '../_components/LevelGame';

function shuffle<T>(items: readonly T[]): T[] {
  return items.map((item) => ({ item, key: Math.random() })).sort((a, b) => a.key - b.key).map(({ item }) => item);
}

export type Kind = 'plan' | 'sign' | 'now' | 'offer' | 'promise';

export const RULES: Record<Kind, Text> = {
  plan: { en: 'Planned before → going to', th: 'วางแผนไว้ก่อนแล้ว ใช้ going to' },
  sign: { en: 'You can see it coming → going to', th: 'เห็นสัญญาณอยู่ตรงหน้า ใช้ going to' },
  now: { en: 'Decided just now → will', th: 'ตัดสินใจตอนนี้เลย ใช้ will' },
  offer: { en: 'An offer to help → will', th: 'เสนอตัวช่วย ใช้ will' },
  promise: { en: 'A promise → will', th: 'คำสัญญา ใช้ will' },
};

type Be = 'am' | 'is' | 'are';
export type Situation = {
  kind: Kind;
  emoji: string;
  /** What happens first, and the sentence with its gap. */
  clue: string;
  line: string;
  be: Be;
  th: string;
  /** What you see at the end of the road. */
  after: Text & { emoji: string };
};

export const SITUATIONS: Situation[] = [
  { kind: 'plan', emoji: '🎫', clue: 'We have our tickets.', line: 'We ___ fly to Phuket.', be: 'are', th: 'เรามีตั๋วแล้ว เราจะบินไปภูเก็ต', after: { en: 'Hello, Phuket!', th: 'สวัสดีภูเก็ต!', emoji: '✈️' } },
  { kind: 'plan', emoji: '🧳', clue: 'His bag is packed.', line: 'He ___ travel tomorrow.', be: 'is', th: 'เขาจัดกระเป๋าแล้ว เขาจะเดินทางพรุ่งนี้', after: { en: 'Have a good trip!', th: 'เดินทางปลอดภัย!', emoji: '🚆' } },
  { kind: 'plan', emoji: '📚', clue: 'She paid for the course last week.', line: 'She ___ study English.', be: 'is', th: 'เธอจ่ายค่าเรียนเมื่อสัปดาห์ก่อน เธอจะเรียนภาษาอังกฤษ', after: { en: 'She is in class!', th: 'เธอเรียนอยู่!', emoji: '👩‍🎓' } },
  { kind: 'plan', emoji: '💰', clue: 'They saved money all year.', line: 'They ___ buy a car.', be: 'are', th: 'พวกเขาเก็บเงินทั้งปี พวกเขาจะซื้อรถ', after: { en: 'A new car!', th: 'รถคันใหม่!', emoji: '🚗' } },
  { kind: 'plan', emoji: '📅', clue: 'I booked a table yesterday.', line: 'I ___ eat at the beach.', be: 'am', th: 'ฉันจองโต๊ะเมื่อวาน ฉันจะกินข้าวที่ชายหาด', after: { en: 'Dinner is ready!', th: 'อาหารพร้อมแล้ว!', emoji: '🍲' } },
  { kind: 'sign', emoji: '🌩️', clue: 'Look at those dark clouds!', line: 'It ___ rain.', be: 'is', th: 'ดูเมฆดำสิ! ฝนจะตก', after: { en: 'It is raining!', th: 'ฝนตกแล้ว!', emoji: '🌧️' } },
  { kind: 'sign', emoji: '🥛', clue: 'The glass is moving. Watch out!', line: 'It ___ fall!', be: 'is', th: 'แก้วกำลังเลื่อน ระวัง! มันจะตก', after: { en: 'Crash!', th: 'เพล้ง!', emoji: '💥' } },
  { kind: 'sign', emoji: '🚦', clue: 'The bus is stuck in traffic.', line: 'We ___ be late!', be: 'are', th: 'รถเมล์ติดอยู่ เราจะไปสาย', after: { en: 'We are late!', th: 'เราสายแล้ว!', emoji: '⏰' } },
  { kind: 'sign', emoji: '🚣', clue: 'The boat has a big hole.', line: 'It ___ sink!', be: 'is', th: 'เรือมีรูใหญ่ มันจะจม', after: { en: 'Swim!', th: 'ว่ายน้ำเร็ว!', emoji: '🌊' } },
  { kind: 'sign', emoji: '🍌', clue: 'He does not see the banana!', line: 'He ___ slip!', be: 'is', th: 'เขาไม่เห็นกล้วย! เขาจะลื่น', after: { en: 'Ouch!', th: 'โอ๊ย!', emoji: '🤕' } },
  { kind: 'now', emoji: '📱', clue: 'Oh, the phone is ringing! Wait.', line: 'I ___ answer it.', be: 'am', th: 'โทรศัพท์ดัง! รอแป๊บ ฉันจะรับเอง', after: { en: 'Hello?', th: 'ฮัลโหล?', emoji: '🗣️' } },
  { kind: 'now', emoji: '🤔', clue: 'Tea or coffee? Hmm…', line: 'I ___ have tea, please.', be: 'am', th: 'ชาหรือกาแฟ? อืม… ฉันเอาชา', after: { en: 'Here is your tea!', th: 'ชาได้แล้ว!', emoji: '🍵' } },
  { kind: 'now', emoji: '🔒', clue: 'Oh no, the shop is closed! OK…', line: 'I ___ come back later.', be: 'am', th: 'ร้านปิด! งั้นฉันจะกลับมาใหม่', after: { en: 'Now it is open!', th: 'เปิดแล้ว!', emoji: '🏪' } },
  { kind: 'now', emoji: '🥶', clue: 'Brr, it is cold! Wait.', line: 'I ___ close the window.', be: 'am', th: 'หนาวจัง! รอแป๊บ ฉันจะปิดหน้าต่าง', after: { en: 'Nice and warm!', th: 'อุ่นสบาย!', emoji: '😌' } },
  { kind: 'offer', emoji: '🛍️', clue: 'Your bag looks heavy.', line: 'I ___ carry it for you.', be: 'am', th: 'กระเป๋าคุณดูหนัก ฉันจะถือให้', after: { en: 'Thank you!', th: 'ขอบคุณ!', emoji: '💪' } },
  { kind: 'offer', emoji: '📝', clue: 'Is the homework hard? Don’t worry.', line: 'I ___ help you.', be: 'am', th: 'การบ้านยากไหม? ไม่ต้องห่วง ฉันจะช่วย', after: { en: 'Now I understand!', th: 'เข้าใจแล้ว!', emoji: '💡' } },
  { kind: 'offer', emoji: '👛', clue: 'No wallet? No problem.', line: 'I ___ pay for lunch.', be: 'am', th: 'ลืมกระเป๋าเงิน? ไม่เป็นไร ฉันจะจ่ายให้', after: { en: 'You are so kind!', th: 'คุณใจดีมาก!', emoji: '🍛' } },
  { kind: 'promise', emoji: '🤙', clue: 'Don’t be sad, Mum. I promise:', line: 'I ___ call every day.', be: 'am', th: 'แม่อย่าเศร้านะ สัญญาว่าจะโทรทุกวัน', after: { en: 'Hi, Mum!', th: 'สวัสดีแม่!', emoji: '👵' } },
  { kind: 'promise', emoji: '🌙', clue: 'I promise:', line: 'I ___ be home before ten.', be: 'am', th: 'สัญญาว่าจะกลับบ้านก่อนสี่ทุ่ม', after: { en: 'Home at last!', th: 'ถึงบ้านแล้ว!', emoji: '🏠' } },
  { kind: 'promise', emoji: '💵', clue: 'Thanks for the money. I promise:', line: 'I ___ pay you back.', be: 'am', th: 'ขอบคุณสำหรับเงิน สัญญาว่าจะคืนให้', after: { en: 'Here you are!', th: 'นี่เงินคืน!', emoji: '🤝' } },
];

export const LEVELS = [
  { title: 'Plan or now', titleTh: 'แผน / ตอนนี้' },
  { title: 'Help or signs', titleTh: 'ช่วย / สัญญาณ' },
  { title: 'All roads', titleTh: 'รวมทุกแบบ' },
];

export const isWill = (kind: Kind): boolean => kind === 'now' || kind === 'offer' || kind === 'promise';
export const answerFor = ({ kind, be }: Situation): string => (isWill(kind) ? 'will' : `${be} going to`);

export function makeTrip(level: number): Situation[] {
  const some = (kind: Kind, count: number) => shuffle(SITUATIONS.filter((entry) => entry.kind === kind)).slice(0, count);
  if (level === 0) {
    const plans = Math.random() < 0.5 ? 3 : 2;
    return shuffle([...some('plan', plans), ...some('now', 5 - plans)]);
  }
  if (level === 1) {
    const signs = Math.random() < 0.5 ? 3 : 2;
    return shuffle([...some('sign', signs), ...some('offer', 1), ...some('promise', 4 - signs)]);
  }
  return shuffle([...some('plan', 2), ...some('sign', 1), ...some('now', 1), ...some('offer', 1), ...some('promise', 1)]);
}

export const ALL_SENTENCES: Text[] = SITUATIONS.map((entry) => ({
  en: `${entry.clue} ${entry.line.replace('___', answerFor(entry))}`,
  th: entry.th,
}));
