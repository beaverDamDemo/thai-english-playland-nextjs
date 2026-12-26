// English content for Sushi Questions (Pattaya lesson 4, "do / does / did").
// A customer gives the answer; the learner builds the question from plates.
// Also read by the Lesson Content page.

import type { Text } from '../_components/LevelGame';

function shuffle<T>(items: readonly T[]): T[] {
  return items.map((item) => ({ item, key: Math.random() })).sort((a, b) => a.key - b.key).map(({ item }) => item);
}

export type Aux = 'Do' | 'Does' | 'Did';
type Subject = Text & {
  aux: 'Do' | 'Does';
  /** Who answers: "Yes, I do." for "Do you …?" */
  reply: string;
};

const SUBJECTS: Subject[] = [
  { en: 'you', th: 'คุณ', aux: 'Do', reply: 'I' },
  { en: 'they', th: 'พวกเขา', aux: 'Do', reply: 'they' },
  { en: 'she', th: 'เธอ', aux: 'Does', reply: 'she' },
  { en: 'he', th: 'เขา', aux: 'Does', reply: 'he' },
];

type Action = Text & {
  /** The base verb, the only right one after do / does / did. */
  verb: string;
  s: string;
  past: string;
  rest: string;
  emoji: string;
};

const ACTIONS: Action[] = [
  { en: 'go to the beach', th: 'ไปทะเล', verb: 'go', s: 'goes', past: 'went', rest: 'to the beach', emoji: '🏖️' },
  { en: 'eat sushi', th: 'กินซูชิ', verb: 'eat', s: 'eats', past: 'ate', rest: 'sushi', emoji: '🍣' },
  { en: 'drink coffee', th: 'ดื่มกาแฟ', verb: 'drink', s: 'drinks', past: 'drank', rest: 'coffee', emoji: '☕' },
  { en: 'see the cat', th: 'เห็นแมว', verb: 'see', s: 'sees', past: 'saw', rest: 'the cat', emoji: '🐱' },
  { en: 'cook rice', th: 'หุงข้าว', verb: 'cook', s: 'cooks', past: 'cooked', rest: 'rice', emoji: '🍚' },
  { en: 'play football', th: 'เล่นฟุตบอล', verb: 'play', s: 'plays', past: 'played', rest: 'football', emoji: '⚽' },
  { en: 'buy fruit', th: 'ซื้อผลไม้', verb: 'buy', s: 'buys', past: 'bought', rest: 'fruit', emoji: '🍉' },
  { en: 'watch TV', th: 'ดูทีวี', verb: 'watch', s: 'watches', past: 'watched', rest: 'TV', emoji: '📺' },
  { en: 'ride a bike', th: 'ขี่จักรยาน', verb: 'ride', s: 'rides', past: 'rode', rest: 'a bike', emoji: '🚲' },
  { en: 'take the bus', th: 'ขึ้นรถเมล์', verb: 'take', s: 'takes', past: 'took', rest: 'the bus', emoji: '🚌' },
];

const EVERY_DAY: Text = { en: 'every day', th: 'ทุกวัน' };
const YESTERDAY: Text = { en: 'yesterday', th: 'เมื่อวาน' };

export const LEVELS = [
  { title: 'Do / Does', titleTh: 'ทุกวัน' },
  { title: '+ Did', titleTh: 'เมื่อวาน' },
  { title: 'Go / went', titleTh: 'รูปกริยา' },
];

export type Order = {
  /** The three gaps, in order: "Did", "she", "go". */
  parts: [Aux, string, string];
  /** "to the beach yesterday?" */
  rest: string;
  th: string;
  reply: string;
  emoji: string;
  plates: string[];
};

export const RULES: Record<Aux, Text> = {
  Do: { en: 'you, they → Do', th: 'you, they ใช้ Do' },
  Does: { en: 'he, she → Does', th: 'he, she ใช้ Does' },
  Did: { en: 'yesterday → Did', th: 'เมื่อวาน (yesterday) ใช้ Did' },
};
export const verbRule = ([aux, , verb]: Order['parts']): Text => ({
  en: `After ${aux}, use “${verb}”. Nothing added.`,
  th: `หลัง ${aux} ใช้ ${verb} ไม่ต้องเปลี่ยนรูป`,
});

function makeOrder(level: number, aux: Aux, subject: Subject, action: Action): Order {
  const past = aux === 'Did';
  const time = past ? YESTERDAY : EVERY_DAY;
  const yes = Math.random() < 0.6;
  const helper = aux.toLowerCase();
  // he / she sound alike in Thai, so the wrong person always comes from the other group.
  const other = shuffle(SUBJECTS.filter((entry) => entry.aux !== subject.aux))[0];
  // After "did" the tempting mistake is "went"; after "does" it is "goes".
  const trap = past ? action.past : action.s;
  return {
    parts: [aux, subject.en, action.verb],
    rest: `${action.rest} ${time.en}?`,
    th: `${subject.th}${action.th}${time.th}ไหม`,
    // Level 3 gives nothing away.
    reply: level === 2 ? (yes ? 'Yes!' : 'No!') : `${yes ? 'Yes' : 'No'}, ${subject.reply} ${helper}${yes ? '' : 'n’t'}.`,
    emoji: action.emoji,
    plates: shuffle([
      'Do',
      'Does',
      ...(level > 0 ? ['Did'] : []),
      subject.en,
      level === 2 ? trap : other.en,
      action.verb,
    ]),
  };
}

export function makeOrders(level: number): Order[] {
  const subjects = shuffle(SUBJECTS);
  const actions = shuffle(ACTIONS);
  // Every person asks once; from level 2 one of each group asks about yesterday.
  const past = level === 0 ? [] : [subjects.find((s) => s.aux === 'Do'), subjects.find((s) => s.aux === 'Does')];
  return subjects.map((subject, index) =>
    makeOrder(level, past.includes(subject) ? 'Did' : subject.aux, subject, actions[index]),
  );
}

/** Examples for the Lesson Content page. */
export const ALL_QUESTIONS: Text[] = ACTIONS.flatMap((action, index) => {
  const subject = SUBJECTS[index % SUBJECTS.length];
  return ([subject.aux, 'Did'] as Aux[]).map((aux) => {
    const time = aux === 'Did' ? YESTERDAY : EVERY_DAY;
    return { en: `${aux} ${subject.en} ${action.en} ${time.en}?`, th: `${subject.th}${action.th}${time.th}ไหม` };
  });
});
