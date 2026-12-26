// English content for the Family Members lesson: the family words, the tree layouts and the
// random families and questions. Also read by the Lesson Content page.

export const MEMBER_IDS = [
  'mother',
  'father',
  'brother',
  'sister',
  'grandmother',
  'grandfather',
  'aunt',
  'uncle',
  'cousin',
] as const;
export type MemberId = (typeof MEMBER_IDS)[number];

export type Member = {
  id: MemberId;
  word: string;
  /** Thai for this place in the tree: the grandparents, aunt and uncle are the mother's side. */
  thai: string;
  /** What the word means, shown on the Lesson Content page. */
  note: string;
  emoji: string;
};

export const MEMBERS: Record<MemberId, Member> = {
  mother: { id: 'mother', word: 'mother', thai: 'แม่', note: 'mom', emoji: '👩' },
  father: { id: 'father', word: 'father', thai: 'พ่อ', note: 'dad', emoji: '👨' },
  brother: { id: 'brother', word: 'brother', thai: 'พี่ชาย / น้องชาย', note: 'a boy with the same parents', emoji: '👦' },
  sister: { id: 'sister', word: 'sister', thai: 'พี่สาว / น้องสาว', note: 'a girl with the same parents', emoji: '👧' },
  grandmother: { id: 'grandmother', word: 'grandmother', thai: 'ยาย', note: "your mother's or father's mother", emoji: '👵' },
  grandfather: { id: 'grandfather', word: 'grandfather', thai: 'ตา', note: "your mother's or father's father", emoji: '👴' },
  aunt: { id: 'aunt', word: 'aunt', thai: 'ป้า / น้า', note: "your parent's sister", emoji: '👩' },
  uncle: { id: 'uncle', word: 'uncle', thai: 'ลุง / น้า', note: "your parent's brother", emoji: '👨' },
  cousin: { id: 'cousin', word: 'cousin', thai: 'ลูกพี่ลูกน้อง', note: "your aunt's or uncle's child", emoji: '🧒' },
};

/** Who looks like whom: two people of one kind are never in the tray together. */
export type Kind = 'old-woman' | 'old-man' | 'woman' | 'man' | 'girl' | 'boy';

/** One person in a family: where they sit in the tree and how they look. */
export type Person = {
  /** 'me', or the family word. */
  id: MemberId | 'me';
  kind: Kind;
  emoji: string;
  /** Picture frame color. */
  frame: string;
  /** Position in the tree box, in percent. */
  x: number;
  y: number;
};

/** A line of the tree, in percent of the tree box. */
export type Line = { x1: number; y1: number; x2: number; y2: number; marriage?: boolean };

export type Family = {
  people: Person[];
  lines: Line[];
  /** In the big tree: whose child the cousin is. */
  cousinParent?: 'aunt' | 'uncle';
  /** Who already stands in the tree at the start. */
  preset: Person['id'][];
};

export type FamilyLevel = {
  title: string;
  titleTh: string;
  /** 'place': put people into the tree. 'find': the tree is full; tap the person asked for. */
  mode: 'place' | 'find';
  tree: 'home' | 'big';
};

export const LEVELS: FamilyLevel[] = [
  { title: 'My Home', titleTh: 'บ้านของฉัน', mode: 'place', tree: 'home' },
  { title: 'Big Family', titleTh: 'ครอบครัวใหญ่', mode: 'place', tree: 'big' },
  { title: 'Who Is Who?', titleTh: 'ใครเป็นใคร', mode: 'find', tree: 'big' },
];

export const FAMILIES_PER_LEVEL = 2;
export const QUESTIONS_PER_FAMILY = 5;

// Skin tones and hair: each side of the family has its own tone, so families look mixed.
const TONES = ['🏻', '🏼', '🏽', '🏾', '🏿'] as const;
const WOMEN = ['👩', '👩‍🦰', '👩‍🦱', '👱‍♀️'];
const MEN = ['👨', '👨‍🦱', '👨‍🦰', '👱‍♂️', '🧔', '👨‍🦲'];
const FRAMES = ['#f28b82', '#f7b955', '#8fd18f', '#7ec8e3', '#b39ddb', '#f48fb1', '#ffd54f', '#80cbc4'];

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

/**
 * Put a skin tone on an emoji. A tone goes right after the first person character,
 * which keeps hair sequences such as 👩‍🦰 whole.
 */
function toned(emoji: string, tone: string): string {
  const [first, ...rest] = Array.from(emoji);
  return first + tone + rest.join('');
}

function looks(kind: Kind, tone: string): string {
  switch (kind) {
    case 'old-woman':
      return toned('👵', tone);
    case 'old-man':
      return toned('👴', tone);
    case 'woman':
      return toned(pick(WOMEN), tone);
    case 'man':
      return toned(pick(MEN), tone);
    case 'girl':
      return toned('👧', tone);
    case 'boy':
      return toned('👦', tone);
  }
}

/** Make a new random family for a level's tree. */
export function makeFamily(tree: FamilyLevel['tree']): Family {
  const tones = shuffle(TONES);
  const momSide = tones[0];
  // Half the families have parents of the same tone.
  const dadSide = Math.random() < 0.5 ? momSide : tones[1];
  const frames = shuffle(FRAMES);
  let frameIndex = 0;
  const nextFrame = () => frames[frameIndex++ % frames.length];
  const childTone = () => (Math.random() < 0.5 ? momSide : dadSide);
  const meKind: Kind = Math.random() < 0.5 ? 'girl' : 'boy';

  const person = (id: Person['id'], kind: Kind, tone: string, x: number, y: number): Person => ({
    id,
    kind,
    emoji: id === 'me' ? toned(meKind === 'girl' ? '👧' : '👦', tone) : looks(kind, tone),
    frame: id === 'me' ? '#ffd23f' : nextFrame(),
    x,
    y,
  });

  if (tree === 'home') {
    // Mother and father on top; me, a brother and a sister in a random order below.
    const kids = shuffle(['me', 'brother', 'sister'] as const);
    const kidX = [20, 50, 80];
    const people: Person[] = [
      person('mother', 'woman', momSide, 32, 22),
      person('father', 'man', dadSide, 68, 22),
      ...kids.map((id, index) =>
        person(
          id,
          id === 'me' ? meKind : id === 'brother' ? 'boy' : 'girl',
          childTone(),
          kidX[index],
          76,
        ),
      ),
    ];
    const lines: Line[] = [
      { x1: 32, y1: 22, x2: 68, y2: 22, marriage: true },
      { x1: 50, y1: 22, x2: 50, y2: 52 },
      { x1: 20, y1: 52, x2: 80, y2: 52 },
      ...kidX.map((x) => ({ x1: x, y1: 52, x2: x, y2: 76 })),
    ];
    return { people, lines, preset: ['me'] };
  }

  // The big tree: mother's parents on top; their children uncle, aunt and mother; father married
  // in; me and one brother or sister below; one cousin under the aunt or the uncle.
  const sibling = Math.random() < 0.5 ? 'brother' : 'sister';
  const cousinParent = Math.random() < 0.5 ? 'aunt' : 'uncle';
  const cousinKind: Kind = Math.random() < 0.5 ? 'girl' : 'boy';
  const cousinX = cousinParent === 'uncle' ? 12 : 37;
  const people: Person[] = [
    person('grandfather', 'old-man', momSide, 27, 13),
    person('grandmother', 'old-woman', momSide, 47, 13),
    person('uncle', 'man', momSide, 12, 48),
    person('aunt', 'woman', momSide, 37, 48),
    person('mother', 'woman', momSide, 62, 48),
    person('father', 'man', dadSide, 87, 48),
    person('cousin', cousinKind, momSide, cousinX, 84),
    person('me', meKind, childTone(), 62, 84),
    person(sibling, sibling === 'brother' ? 'boy' : 'girl', childTone(), 87, 84),
  ];
  const lines: Line[] = [
    { x1: 27, y1: 13, x2: 47, y2: 13, marriage: true },
    { x1: 37, y1: 13, x2: 37, y2: 31 },
    { x1: 12, y1: 31, x2: 62, y2: 31 },
    { x1: 12, y1: 31, x2: 12, y2: 48 },
    { x1: 37, y1: 31, x2: 37, y2: 48 },
    { x1: 62, y1: 31, x2: 62, y2: 48 },
    { x1: 62, y1: 48, x2: 87, y2: 48, marriage: true },
    { x1: 74.5, y1: 48, x2: 74.5, y2: 67 },
    { x1: 62, y1: 67, x2: 87, y2: 67 },
    { x1: 62, y1: 67, x2: 62, y2: 84 },
    { x1: 87, y1: 67, x2: 87, y2: 84 },
    { x1: cousinX, y1: 48, x2: cousinX, y2: 84 },
  ];
  return {
    people,
    lines,
    cousinParent,
    preset: ['me', 'mother', 'father', sibling],
  };
}

/** The word for a person: "my cousin"; for 'me', "me". */
export function wordOf(person: Person): { word: string; thai: string } {
  if (person.id === 'me') return { word: 'me', thai: 'ฉัน' };
  return { word: MEMBERS[person.id].word, thai: MEMBERS[person.id].thai };
}

/** The people to put in the tree, one at a time, in a random order. */
export function placeOrder(family: Family): Person[] {
  return shuffle(family.people.filter((entry) => !family.preset.includes(entry.id)));
}

/** "Who is …?" questions for the full tree. Each one has exactly one right person. */
export type Question = { en: string; th: string; answer: MemberId };

/** Thai short names for the relational questions (mother's side of the tree). */
const TH_SHORT: Record<MemberId, string> = {
  mother: 'แม่',
  father: 'พ่อ',
  brother: 'พี่ชายหรือน้องชาย',
  sister: 'พี่สาวหรือน้องสาว',
  grandmother: 'ยาย',
  grandfather: 'ตา',
  aunt: 'ป้าหรือน้า',
  uncle: 'ลุงหรือน้า',
  cousin: 'ลูกพี่ลูกน้อง',
};

function questionsFor(answer: MemberId, family: Family): Question[] {
  const direct: Question = {
    en: `Who is my ${MEMBERS[answer].word}?`,
    th: `${TH_SHORT[answer]}ของฉันคือใคร?`,
    answer,
  };
  const cousin = family.people.find((entry) => entry.id === 'cousin');
  const cousinChild = cousin?.kind === 'girl' ? 'daughter' : 'son';
  const relational: Record<MemberId, Question[]> = {
    grandmother: [
      { en: "Who is my mother's mother?", th: 'แม่ของแม่คือใคร?', answer },
      { en: "Who is my grandfather's wife?", th: 'ภรรยาของตาคือใคร?', answer },
    ],
    grandfather: [
      { en: "Who is my mother's father?", th: 'พ่อของแม่คือใคร?', answer },
      { en: "Who is my grandmother's husband?", th: 'สามีของยายคือใคร?', answer },
    ],
    aunt: [{ en: "Who is my mother's sister?", th: 'พี่สาวหรือน้องสาวของแม่คือใคร?', answer }],
    uncle: [
      { en: "Who is my mother's brother?", th: 'พี่ชายหรือน้องชายของแม่คือใคร?', answer },
      { en: "Who is my grandmother's son?", th: 'ลูกชายของยายคือใคร?', answer },
    ],
    mother: [{ en: "Who is my father's wife?", th: 'ภรรยาของพ่อคือใคร?', answer }],
    father: [{ en: "Who is my mother's husband?", th: 'สามีของแม่คือใคร?', answer }],
    cousin: family.cousinParent
      ? [
          {
            en: `Who is my ${family.cousinParent}'s ${cousinChild}?`,
            th: `${cousinChild === 'daughter' ? 'ลูกสาว' : 'ลูกชาย'}ของ${TH_SHORT[family.cousinParent]}คือใคร?`,
            answer,
          },
        ]
      : [],
    brother: [],
    sister: [],
  };
  return [direct, ...relational[answer]];
}

/** Questions for one full tree: each asks for a different person. */
export function makeQuestions(family: Family): Question[] {
  const answers = shuffle(
    family.people.flatMap((entry) => (entry.id === 'me' ? [] : [entry.id])),
  ).slice(0, QUESTIONS_PER_FAMILY);
  return answers.map((answer) => pick(questionsFor(answer, family)));
}
