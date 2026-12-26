// English content for Phuket Detective (Phuket lesson 3, "He / She and His / Her").
// Two thieves, always one man and one woman, took some food. A picture question wins a clue;
// the clue is about one of the two, so he / she / his / her decides who it can be. Nothing
// has to be heard. Also read by the Lesson Content page.

import type { PersonLook } from '../../the-golden-baht-casino/lesson-1/Person';
import { ALL_FACTS } from '../../the-golden-baht-casino/lesson-1/talk';

export type Gender = 'man' | 'woman';
export type Word = 'He' | 'She' | 'His' | 'Her';
export type Text = { en: string; th: string };

export const COLORS = {
  red: { th: 'แดง', hex: '#dc3c3c' },
  blue: { th: 'น้ำเงิน', hex: '#2f6fd0' },
  yellow: { th: 'เหลือง', hex: '#f5c722' },
  black: { th: 'ดำ', hex: '#2b2f36' },
} as const;
export type Color = keyof typeof COLORS;

type Extra = Exclude<PersonLook['extra'], 'none'>;
const EXTRAS: Record<Extra, Text> = {
  glasses: { en: 'glasses', th: 'ใส่แว่นตา' },
  hat: { en: 'a hat', th: 'ใส่หมวก' },
  flower: { en: 'a flower', th: 'มีดอกไม้' },
};
/** Three animals that cannot be mixed up on a small card (a cat and a dog could). */
export const PETS = {
  cat: { en: 'a cat', th: 'มีแมว', emoji: '🐱' },
  elephant: { en: 'an elephant', th: 'มีช้าง', emoji: '🐘' },
  chicken: { en: 'a chicken', th: 'มีไก่', emoji: '🐓' },
} as const;
export type Pet = keyof typeof PETS;

export type Traits = { extra: Extra; pet: Pet; shirt: Color; bag: Color };
export type Trait = keyof Traits;
const VALUES: { [K in Trait]: Traits[K][] } = {
  extra: ['glasses', 'hat', 'flower'],
  pet: ['cat', 'elephant', 'chicken'],
  shirt: ['red', 'blue', 'yellow', 'black'],
  bag: ['red', 'blue', 'yellow', 'black'],
};

export type Name = { name: string; nameTh: string };
export const NAMES: Record<Gender, Name[]> = {
  man: [
    { name: 'Ben', nameTh: 'เบน' }, { name: 'Tom', nameTh: 'ทอม' }, { name: 'Ken', nameTh: 'เคน' },
    { name: 'Jack', nameTh: 'แจ็ค' }, { name: 'Max', nameTh: 'แม็กซ์' }, { name: 'David', nameTh: 'เดวิด' },
  ],
  woman: [
    { name: 'Nok', nameTh: 'นก' }, { name: 'Mali', nameTh: 'มะลิ' }, { name: 'Anna', nameTh: 'แอนนา' },
    { name: 'Ploy', nameTh: 'พลอย' }, { name: 'Sara', nameTh: 'ซาร่า' }, { name: 'Dao', nameTh: 'ดาว' },
  ],
};

export type LevelKind = 'who' | 'whose' | 'both';
export type Level = { kind: LevelKind; title: string; titleTh: string; shows: Trait[] };

export const LEVELS: Level[] = [
  { kind: 'who', title: 'He, she', titleTh: 'เขา เธอ', shows: ['extra', 'pet'] },
  { kind: 'whose', title: 'His, her', titleTh: 'ของเขา ของเธอ', shows: ['shirt', 'bag'] },
  { kind: 'both', title: 'All four', titleTh: 'ครบทั้งสี่คำ', shows: ['extra', 'pet', 'shirt', 'bag'] },
];

export const isOwnerWord = (word: Word) => word === 'His' || word === 'Her';
export const genderOf = (word: Word): Gender => (word === 'He' || word === 'His' ? 'man' : 'woman');
export const wordFor = (gender: Gender, owner: boolean): Word =>
  gender === 'man' ? (owner ? 'His' : 'He') : owner ? 'Her' : 'She';
const thaiFor = (gender: Gender) => (gender === 'man' ? 'เขา' : 'เธอ');

export type Suspect = Name & Traits & { gender: Gender };
export type Clue = { [K in Trait]: { gender: Gender; trait: K; value: Traits[K] } }[Trait];

/** What a person has: "She has a cat." / "Her bag is red." */
export function traitText(gender: Gender, trait: Trait, traits: Pick<Traits, Trait>): Text {
  const who = thaiFor(gender);
  if (trait === 'extra' || trait === 'pet') {
    const info = trait === 'extra' ? EXTRAS[traits.extra] : PETS[traits.pet];
    return { en: `${wordFor(gender, false)} has ${info.en}.`, th: `${who}${info.th}` };
  }
  return {
    en: `${wordFor(gender, true)} ${trait} is ${traits[trait]}.`,
    th: `${trait === 'shirt' ? 'เสื้อ' : 'กระเป๋า'}ของ${who}สี${COLORS[traits[trait]].th}`,
  };
}

export const clueText = (clue: Clue): Text =>
  traitText(clue.gender, clue.trait, { [clue.trait]: clue.value } as unknown as Traits);

export const fits = (suspect: Suspect, clue: Clue) =>
  suspect.gender === clue.gender && suspect[clue.trait] === clue.value;

export type Picture =
  | { kind: 'fact'; emoji: string }
  | { kind: 'thing'; thing: 'bag' | 'ball' | 'cup'; color: Color }
  | { kind: 'family'; relation: string; other: Name };

export type Question = {
  person: Name;
  gender: Gender;
  answer: Word;
  options: Word[];
  /** The sentence after the gap: "is a doctor." */
  rest: string;
  /** The thing or person right after the gap (his / her). */
  noun: string | null;
  th: string;
  picture: Picture;
};

export type Round = {
  question: Question;
  clue: Clue;
  /** Names of the people who fit; the others of this gender are out afterwards. */
  matches: string[];
  /** Everybody still on the board when the clue is read. */
  remaining: string[];
};
export type Game = { suspects: Suspect[]; rounds: Round[] };

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

const THINGS = [
  { thing: 'bag', th: 'กระเป๋า' },
  { thing: 'ball', th: 'ลูกบอล' },
  { thing: 'cup', th: 'แก้ว' },
] as const;
/** The relative is always of the other gender: "his sister" follows Tom, not the sister. */
const RELATIONS: Record<Gender, Text[]> = {
  man: [{ en: 'sister', th: 'น้องสาว' }, { en: 'wife', th: 'ภรรยา' }],
  woman: [{ en: 'brother', th: 'น้องชาย' }, { en: 'husband', th: 'สามี' }],
};

function makeQuestion(gender: Gender, person: Name, kind: Picture['kind'], options: Word[]): Question {
  const who = thaiFor(gender);
  const base = { person, gender, options, answer: wordFor(gender, kind !== 'fact') };
  const intro = `นี่คือ${person.nameTh} `;
  if (kind === 'fact') {
    const fact = pick(ALL_FACTS);
    return { ...base, rest: `is ${fact.word}.`, noun: null, th: `${intro}${who}${fact.th}`, picture: { kind, emoji: fact.emoji } };
  }
  if (kind === 'thing') {
    const { thing, th } = pick(THINGS);
    const color = pick(VALUES.bag);
    return { ...base, rest: `${thing} is ${color}.`, noun: thing, th: `${intro}${th}ของ${who}สี${COLORS[color].th}`, picture: { kind, thing, color } };
  }
  const relation = pick(RELATIONS[gender]);
  const other = pick(NAMES[gender === 'man' ? 'woman' : 'man']);
  return { ...base, rest: `${relation.en} is ${other.name}.`, noun: relation.en, th: `${intro}${relation.th}ของ${who}ชื่อ${other.nameTh}`, picture: { kind, relation: relation.en, other } };
}

function makeQuestions(kind: LevelKind): Question[] {
  const names = { man: shuffle(NAMES.man), woman: shuffle(NAMES.woman) };
  const options = (): Word[] => {
    if (kind === 'both') return ['He', 'She', 'His', 'Her'];
    return kind === 'who' ? ['He', 'She', pick<Word>(['His', 'Her'])] : ['His', 'Her', pick<Word>(['He', 'She'])];
  };
  const pictures: Picture['kind'][] = kind === 'who' ? ['fact', 'fact'] : kind === 'whose' ? ['thing', 'thing'] : ['fact', 'family'];
  return shuffle((['man', 'woman'] as const).flatMap((gender) =>
    pictures.map((picture, index) => makeQuestion(gender, names[gender][index], picture, options()))));
}

function randomTraits(): Traits {
  return { extra: pick(VALUES.extra), pet: pick(VALUES.pet), shirt: pick(VALUES.shirt), bag: pick(VALUES.bag) };
}

function tryGame(level: number): Omit<Game, 'rounds'> & { rounds: Omit<Round, 'question'>[] } | null {
  const { kind } = LEVELS[level];
  const suspects = (['man', 'woman'] as const).flatMap((gender) =>
    shuffle(NAMES[gender]).slice(0, 4).map((name): Suspect => ({ ...name, ...randomTraits(), gender })));
  const cluesFor = (gender: Gender): Clue[] => {
    const thief = suspects.find((suspect) => suspect.gender === gender) as Suspect;
    const traits: Trait[] = kind === 'who' ? ['extra', 'pet'] : kind === 'whose' ? ['shirt', 'bag'] : [pick<Trait>(['extra', 'pet']), pick<Trait>(['shirt', 'bag'])];
    return shuffle(traits).map((trait) => ({ gender, trait, value: thief[trait] }) as Clue);
  };
  const [first, second] = shuffle([cluesFor('man'), cluesFor('woman')]);
  const clues = Math.random() < 0.5 ? [first[0], second[0], first[1], second[1]] : [first[0], second[0], second[1], first[1]];

  let remaining = suspects;
  const rounds: Omit<Round, 'question'>[] = [];
  for (const [index, clue] of clues.entries()) {
    const matches = remaining.filter((suspect) => fits(suspect, clue));
    // First clue about a thief: two people fit. Second: only the thief.
    if (matches.length !== (index < 2 ? 2 : 1)) return null;
    // Somebody of the other gender has the same thing, so the pronoun must be read.
    if (!remaining.some((suspect) => suspect.gender !== clue.gender && suspect[clue.trait] === clue.value)) return null;
    rounds.push({ clue, matches: matches.map(({ name }) => name), remaining: remaining.map(({ name }) => name) });
    remaining = remaining.filter((suspect) => suspect.gender !== clue.gender || matches.includes(suspect));
  }
  return { suspects: shuffle(suspects), rounds };
}

/** Eight suspects (four men, four women) and four clues, two about each thief. */
export function makeGame(level: number): Game {
  let found = tryGame(level);
  while (!found) found = tryGame(level);
  const questions = makeQuestions(LEVELS[level].kind);
  return { suspects: found.suspects, rounds: found.rounds.map((round, index) => ({ ...round, question: questions[index] })) };
}

/** Example sentences for the Lesson Content page. */
export const ALL_SENTENCES: Text[] = (['man', 'woman'] as const).flatMap((gender) => [
  ...VALUES.extra.map((extra) => traitText(gender, 'extra', { extra } as Traits)),
  ...VALUES.pet.map((pet) => traitText(gender, 'pet', { pet } as Traits)),
  ...VALUES.shirt.map((shirt) => traitText(gender, 'shirt', { shirt } as Traits)),
  ...VALUES.bag.map((bag) => traitText(gender, 'bag', { bag } as Traits)),
  ...RELATIONS[gender].map((relation) => ({
    en: `${wordFor(gender, true)} ${relation.en} is ${gender === 'man' ? 'Anna' : 'Tom'}.`,
    th: `${relation.th}ของ${thaiFor(gender)}ชื่อ${gender === 'man' ? 'แอนนา' : 'ทอม'}`,
  })),
]);
