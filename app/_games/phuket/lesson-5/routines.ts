// English content for Island Day (Phuket lesson 5, "Present Simple").
// Four rounds are the four parts of a day. A picture question (drink or drinks?) wins a
// note; the note says who does what, and the -s shows whether it is one person or two.
// don't / doesn't are taught in lesson 6. Nothing has to be heard. Also read by the Lesson
// Content page.

import { NAMES, shuffle, type Gender, type Name, type Text } from '../lesson-3/suspects';

export type Verb = {
  base: string;
  /** With he / she / it. */
  s: string;
  /** A wrong form to choose from: "eating" without is, or "gos". */
  wrong: string;
  rest: string;
  /** The word on the map. */
  label: string;
  emoji: string;
  th: string;
};

const verb = (base: string, s: string, wrong: string, rest: string, label: string, emoji: string, th: string): Verb =>
  ({ base, s, wrong, rest, label, emoji, th });

const PLAIN: Verb[] = [
  verb('swim', 'swims', 'swimming', 'in the sea', 'sea', '🌊', 'ว่ายน้ำในทะเล'),
  verb('eat', 'eats', 'eating', 'noodles', 'noodles', '🍜', 'กินก๋วยเตี๋ยว'),
  verb('drink', 'drinks', 'drinking', 'coffee', 'coffee', '☕', 'ดื่มกาแฟ'),
  verb('sleep', 'sleeps', 'sleeping', 'in the tent', 'tent', '⛺', 'นอนในเต็นท์'),
  verb('sell', 'sells', 'selling', 'fruit', 'fruit', '🍉', 'ขายผลไม้'),
  verb('play', 'plays', 'playing', 'football', 'football', '⚽', 'เล่นฟุตบอล'),
  verb('cook', 'cooks', 'cooking', 'fish', 'fish', '🐟', 'ทำปลา'),
  verb('read', 'reads', 'reading', 'books', 'books', '📚', 'อ่านหนังสือ'),
  verb('feed', 'feeds', 'feeding', 'the chickens', 'chickens', '🐔', 'ให้อาหารไก่'),
  verb('ride', 'rides', 'riding', 'a bike', 'bike', '🚲', 'ขี่จักรยาน'),
];
const SPECIAL: Verb[] = [
  verb('go', 'goes', 'gos', 'to the shop', 'shop', '🏪', 'ไปร้านค้า'),
  verb('do', 'does', 'doos', 'yoga', 'yoga', '🧘', 'เล่นโยคะ'),
  verb('have', 'has', 'haves', 'a snack', 'snack', '🍪', 'กินขนม'),
  verb('study', 'studies', 'studys', 'English', 'English', '🔤', 'เรียนภาษาอังกฤษ'),
  verb('carry', 'carries', 'carrys', 'water', 'water', '💧', 'ขนน้ำ'),
  verb('wash', 'washes', 'washs', 'the boat', 'boat', '⛵', 'ล้างเรือ'),
  verb('watch', 'watches', 'watchs', 'TV', 'TV', '📺', 'ดูทีวี'),
  verb('fix', 'fixes', 'fixs', 'the car', 'car', '🚗', 'ซ่อมรถ'),
  verb('teach', 'teaches', 'teachs', 'dancing', 'dancing', '💃', 'สอนเต้นรำ'),
];

export const TIMES = [
  { id: 'morning', en: 'Every morning', th: 'ทุกเช้า', emoji: '🌅' },
  { id: 'afternoon', en: 'Every afternoon', th: 'ทุกบ่าย', emoji: '☀️' },
  { id: 'evening', en: 'Every evening', th: 'ทุกเย็น', emoji: '🌇' },
  { id: 'night', en: 'Every night', th: 'ทุกคืน', emoji: '🌙' },
] as const;

export type LevelKind = 'names' | 'pronouns' | 'hidden';
export type Level = { kind: LevelKind; title: string; titleTh: string; verbs: Verb[] };

export const LEVELS: Level[] = [
  { kind: 'names', title: 'Eat, eats', titleTh: 'เติม s', verbs: PLAIN },
  { kind: 'pronouns', title: 'Go, goes', titleTh: 'เติม es, ies', verbs: SPECIAL },
  { kind: 'hidden', title: 'One or two?', titleTh: 'คนเดียวหรือสองคน', verbs: [...PLAIN, ...SPECIAL] },
];

export type Person = Name & { gender: Gender };
/** One person or two people who do things together. */
export type Group = { id: string; people: Person[] };

export type Subject = Text & {
  people: Person[];
  /** The verb takes -s. */
  single: boolean;
};
export type Question = { subject: Subject; verb: Verb; answer: string; options: string[] };
export type Round = { question: Question; group: Group; verb: Verb };
export type Game = { groups: Group[]; places: Verb[]; rounds: Round[] };

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

export const isSingle = (group: Group) => group.people.length === 1;
export const groupName = ({ people }: Group): Text => ({
  en: people.map(({ name }) => name).join(' and '),
  th: people.map(({ nameTh }) => nameTh).join('กับ'),
});
export function pronounOf(group: Group): Text {
  if (!isSingle(group)) return { en: 'they', th: 'พวกเขา' };
  return group.people[0].gender === 'man' ? { en: 'he', th: 'เขา' } : { en: 'she', th: 'เธอ' };
}
export const formOf = (item: Verb, single: boolean) => (single ? item.s : item.base);

/** "Every morning, Mali swims in the sea." `who` is null when the name is hidden. */
export function sentence(time: number, who: Text | null, item: Verb, single: boolean): Text {
  return {
    en: `${TIMES[time].en}, ${who?.en ?? '___'} ${formOf(item, single)} ${item.rest}.`,
    th: `${TIMES[time].th} ${who?.th ?? '___ '}${item.th}`,
  };
}

/** Six places, two or three groups and one round for each part of the day. */
export function makeGame(level: number): Game {
  const { kind, verbs } = LEVELS[level];
  const people = (gender: Gender) => shuffle(NAMES[gender]).map((name): Person => ({ ...name, gender }));
  const men = people('man');
  const women = people('woman');
  const pair: Group = { id: 'pair', people: shuffle([men[0], women[0]]) };
  const man: Group = { id: 'man', people: [men[1]] };
  const woman: Group = { id: 'woman', people: [women[1]] };
  const solo = pick([man, woman]);
  // Without a name, he and she look the same, so One or two? has only one person and the pair.
  const groups = kind === 'hidden' ? [solo, pair] : [woman, man, pair];
  const doers = shuffle(kind === 'hidden' ? [solo, solo, pair, pair] : [woman, man, pair, pick(groups)]);

  const places = shuffle(verbs).slice(0, 6);
  const targets = shuffle(places).slice(0, 4);

  const single = (person: Person): Subject => ({ en: person.name, th: person.nameTh, people: [person], single: true });
  const couple: Subject = { en: `${men[2].name} and ${women[2].name}`, th: `${men[2].nameTh}กับ${women[2].nameTh}`, people: [men[2], women[2]], single: false };
  const speaker = pick([men[3], women[3]]);
  const talking: Subject = pick([
    { en: 'I', th: 'ฉัน', people: [speaker], single: false },
    { en: 'we', th: 'เรา', people: [men[3], women[3]], single: false },
  ]);
  const subjects = shuffle(kind === 'pronouns'
    ? [single(men[4]), single(women[4]), single(pick([men[5], women[5]])), couple]
    : [single(men[4]), single(women[4]), couple, talking]);
  const asked = shuffle(verbs);

  return {
    groups: shuffle(groups),
    places,
    rounds: targets.map((target, index) => {
      const subject = subjects[index];
      const item = asked[index];
      return {
        group: doers[index],
        verb: target,
        question: { subject, verb: item, answer: formOf(item, subject.single), options: shuffle([item.base, item.s, item.wrong]) },
      };
    }),
  };
}

/** Example sentences for the Lesson Content page. */
export const ALL_SENTENCES: (Text & { emoji: string })[] = [...PLAIN, ...SPECIAL].map((item) => ({
  en: `They ${item.base} ${item.rest}. She ${item.s} ${item.rest}.`,
  th: `พวกเขา${item.th} · เธอ${item.th}`,
  emoji: item.emoji,
}));
