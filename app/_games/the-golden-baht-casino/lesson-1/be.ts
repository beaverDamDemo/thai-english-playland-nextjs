// English content for Chip Table (Golden Baht Casino lesson 1, "Forms of be: is / am / are").
// Every card is one sentence with a gap for am / is / are. Also read by the Lesson Content page.

export type BeForm = 'am' | 'is' | 'are';
export type Pronoun = 'I' | 'you' | 'he' | 'she' | 'it' | 'we' | 'they';

export type BeCard = {
  /** Words before the gap (empty when the sentence starts with the gap, as in a question). */
  before: string;
  /** Words after the gap, with the full stop or question mark. */
  after: string;
  answer: BeForm;
  /** Which pronoun the subject stands for ("The cat" → it), used in the explanation. */
  who: Pronoun;
  emoji: string;
  /** The whole sentence in Thai. */
  th: string;
};

export type Level = {
  title: string;
  titleTh: string;
  cards: BeCard[];
};

export const FORM_FOR: Record<Pronoun, BeForm> = {
  I: 'am',
  you: 'are',
  he: 'is',
  she: 'is',
  it: 'is',
  we: 'are',
  they: 'are',
};

/** The words each chip goes with, printed on the chip. */
export const CHIP_WORDS: Record<BeForm, string> = {
  am: 'I',
  is: 'he · she · it',
  are: 'you · we · they',
};

export const FORMS: BeForm[] = ['am', 'is', 'are'];

const card = (
  before: string,
  answer: BeForm,
  after: string,
  who: Pronoun,
  emoji: string,
  th: string,
): BeCard => ({ before, answer, after, who, emoji, th });

export const LEVELS: Level[] = [
  {
    title: 'I · You · He',
    titleTh: 'ฉัน คุณ เขา',
    cards: [
      card('I', 'am', 'happy.', 'I', '🙂', 'ฉันมีความสุข'),
      card('I', 'am', 'hungry.', 'I', '🍜', 'ฉันหิว'),
      card('I', 'am', 'a teacher.', 'I', '👩‍🏫', 'ฉันเป็นครู'),
      card('You', 'are', 'tall.', 'you', '🦒', 'คุณตัวสูง'),
      card('You', 'are', 'my friend.', 'you', '🤝', 'คุณเป็นเพื่อนของฉัน'),
      card('He', 'is', 'a doctor.', 'he', '👨‍⚕️', 'เขาเป็นหมอ'),
      card('He', 'is', 'tired.', 'he', '😴', 'เขาเหนื่อย'),
      card('She', 'is', 'a cook.', 'she', '👩‍🍳', 'เธอเป็นแม่ครัว'),
      card('She', 'is', 'at home.', 'she', '🏠', 'เธออยู่ที่บ้าน'),
      card('It', 'is', 'hot today.', 'it', '☀️', 'วันนี้อากาศร้อน'),
      card('It', 'is', 'a cat.', 'it', '🐱', 'มันเป็นแมว'),
      card('We', 'are', 'friends.', 'we', '👫', 'เราเป็นเพื่อนกัน'),
      card('We', 'are', 'late.', 'we', '⏰', 'เรามาสาย'),
      card('They', 'are', 'students.', 'they', '🧑‍🎓', 'พวกเขาเป็นนักเรียน'),
      card('They', 'are', 'at the beach.', 'they', '🏖️', 'พวกเขาอยู่ที่ชายหาด'),
    ],
  },
  {
    title: 'People & Things',
    titleTh: 'คนและสิ่งของ',
    cards: [
      card('The cat', 'is', 'black.', 'it', '🐈‍⬛', 'แมวตัวนี้สีดำ'),
      card('The coffee', 'is', 'hot.', 'it', '☕', 'กาแฟร้อน'),
      card('My mother', 'is', 'a nurse.', 'she', '👩‍⚕️', 'แม่ของฉันเป็นพยาบาล'),
      card('My father', 'is', 'at work.', 'he', '💼', 'พ่อของฉันอยู่ที่ทำงาน'),
      card('Somchai', 'is', 'my brother.', 'he', '👦', 'สมชายเป็นพี่ชายของฉัน'),
      card('The shops', 'are', 'open.', 'they', '🏪', 'ร้านค้าเปิดอยู่'),
      card('The bananas', 'are', 'cheap.', 'they', '🍌', 'กล้วยราคาถูก'),
      card('My friends', 'are', 'here.', 'they', '👯', 'เพื่อน ๆ ของฉันอยู่ที่นี่'),
      card('Bangkok', 'is', 'a big city.', 'it', '🏙️', 'กรุงเทพฯ เป็นเมืองใหญ่'),
      card('The children', 'are', 'in the garden.', 'they', '🧒', 'เด็ก ๆ อยู่ในสวน'),
      card('Nok and I', 'are', 'cousins.', 'we', '👭', 'ฉันกับนกเป็นลูกพี่ลูกน้องกัน'),
      card('The weather', 'is', 'nice today.', 'it', '🌤️', 'วันนี้อากาศดี'),
      card('My phone', 'is', 'new.', 'it', '📱', 'โทรศัพท์ของฉันเป็นของใหม่'),
    ],
  },
  {
    title: 'Not & Questions',
    titleTh: 'ปฏิเสธและคำถาม',
    cards: [
      card('I', 'am', 'not tired.', 'I', '💪', 'ฉันไม่เหนื่อย'),
      card('She', 'is', 'not at home.', 'she', '🚪', 'เธอไม่อยู่บ้าน'),
      card('They', 'are', 'not late.', 'they', '⏱️', 'พวกเขาไม่สาย'),
      card('The soup', 'is', 'not hot.', 'it', '🥣', 'ซุปไม่ร้อน'),
      card('We', 'are', 'not ready.', 'we', '🧳', 'เรายังไม่พร้อม'),
      card('', 'are', 'you hungry?', 'you', '🍛', 'คุณหิวไหม'),
      card('', 'is', 'he a teacher?', 'he', '👨‍🏫', 'เขาเป็นครูใช่ไหม'),
      card('', 'are', 'they your friends?', 'they', '🧑‍🤝‍🧑', 'พวกเขาเป็นเพื่อนของคุณใช่ไหม'),
      card('', 'is', 'it cold today?', 'it', '🥶', 'วันนี้อากาศหนาวไหม'),
      card('', 'am', 'I late?', 'I', '⌚', 'ฉันมาสายไหม'),
      card('', 'are', 'the bananas cheap?', 'they', '🍌', 'กล้วยราคาถูกไหม'),
    ],
  },
];

/** Cards dealt per level: short on purpose. */
export const CARDS_PER_LEVEL = 6;

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A random hand for a level: CARDS_PER_LEVEL cards, every chip needed at least once
 * when the level has cards for it.
 */
export function dealHand(level: number): BeCard[] {
  const pool = shuffle(LEVELS[level].cards);
  const hand: BeCard[] = [];
  for (const form of FORMS) {
    const first = pool.find((entry) => entry.answer === form && !hand.includes(entry));
    if (first) hand.push(first);
  }
  for (const entry of pool) {
    if (hand.length >= CARDS_PER_LEVEL) break;
    if (!hand.includes(entry)) hand.push(entry);
  }
  return shuffle(hand);
}

/** "Are" at the start of a question, "are" inside a sentence. */
export function formText(form: BeForm, entry: BeCard): string {
  return entry.before ? form : form[0].toUpperCase() + form.slice(1);
}

/** The whole sentence with the right form, for speech and the Lesson Content page. */
export function fullSentence(entry: BeCard): string {
  return [entry.before, formText(entry.answer, entry), entry.after].filter(Boolean).join(' ');
}
