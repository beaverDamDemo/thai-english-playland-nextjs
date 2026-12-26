// English content for Cheeky Monkey (Phuket lesson 3, "Place Prepositions").
// The monkey hides four things. A picture question wins a search; a written clue says where
// to look. Nothing has to be heard. Also read by the Lesson Content page.

export type Prep = 'in' | 'on' | 'under' | 'next to' | 'at';

export const PREPS: Record<Prep, { en: string; th: string; thai: string }> = {
  in: { en: 'in = inside', th: 'in = ข้างใน', thai: 'ใน' },
  on: { en: 'on = on top, touching', th: 'on = อยู่ข้างบน แตะกัน', thai: 'บน' },
  under: { en: 'under = below', th: 'under = ข้างใต้', thai: 'ใต้' },
  'next to': { en: 'next to = beside', th: 'next to = ข้าง ๆ', thai: 'ข้าง' },
  at: { en: 'at + a place we go to', th: 'at + สถานที่ที่เราไป', thai: 'ที่' },
};

export type ObjectId =
  | 'bed' | 'table' | 'chair' | 'cupboard' | 'box' | 'fridge'
  | 'car' | 'bench' | 'tree'
  | 'school' | 'home' | 'market' | 'temple' | 'bank' | 'bus stop';

type ObjectInfo = {
  /** With its article, as used after the preposition: "the bed", but "home". */
  phrase: string;
  th: string;
  /** Where something can be. Only spots with one possible preposition are listed. */
  preps: Prep[];
};

export const OBJECTS: Record<ObjectId, ObjectInfo> = {
  bed: { phrase: 'the bed', th: 'เตียง', preps: ['on', 'under', 'next to'] },
  table: { phrase: 'the table', th: 'โต๊ะ', preps: ['on', 'under', 'next to'] },
  chair: { phrase: 'the chair', th: 'เก้าอี้', preps: ['on', 'under', 'next to'] },
  cupboard: { phrase: 'the cupboard', th: 'ตู้', preps: ['in', 'on', 'next to'] },
  box: { phrase: 'the box', th: 'กล่อง', preps: ['in', 'on', 'next to'] },
  fridge: { phrase: 'the fridge', th: 'ตู้เย็น', preps: ['in', 'on', 'next to'] },
  car: { phrase: 'the car', th: 'รถ', preps: ['in', 'on', 'next to'] },
  bench: { phrase: 'the bench', th: 'ม้านั่ง', preps: ['on', 'under', 'next to'] },
  tree: { phrase: 'the tree', th: 'ต้นไม้', preps: ['under'] },
  school: { phrase: 'school', th: 'โรงเรียน', preps: ['at'] },
  home: { phrase: 'home', th: 'บ้าน', preps: ['at'] },
  market: { phrase: 'the market', th: 'ตลาด', preps: ['at'] },
  temple: { phrase: 'the temple', th: 'วัด', preps: ['at'] },
  bank: { phrase: 'the bank', th: 'ธนาคาร', preps: ['at'] },
  'bus stop': { phrase: 'the bus stop', th: 'ป้ายรถเมล์', preps: ['at'] },
};

const WITH_UNDER: ObjectId[] = ['bed', 'table', 'chair'];
const WITH_IN: ObjectId[] = ['cupboard', 'box', 'fridge'];
const OUTDOORS: ObjectId[] = ['car', 'bench', 'box', 'tree'];
const TOWN: ObjectId[] = ['school', 'home', 'market', 'temple', 'bank', 'bus stop'];

export type Named = { en: string; th: string; emoji: string };

/** Things the monkey takes ("Your phone"). */
export const THINGS: Named[] = [
  { en: 'phone', th: 'โทรศัพท์', emoji: '📱' },
  { en: 'key', th: 'กุญแจ', emoji: '🔑' },
  { en: 'camera', th: 'กล้อง', emoji: '📷' },
  { en: 'hat', th: 'หมวก', emoji: '👒' },
  { en: 'watch', th: 'นาฬิกา', emoji: '⌚' },
  { en: 'book', th: 'หนังสือ', emoji: '📕' },
  { en: 'umbrella', th: 'ร่ม', emoji: '☂️' },
  { en: 'ticket', th: 'ตั๋ว', emoji: '🎫' },
];

const ANIMALS: Named[] = [
  { en: 'The cat', th: 'แมว', emoji: '🐈' },
  { en: 'The dog', th: 'หมา', emoji: '🐕' },
  { en: 'The frog', th: 'กบ', emoji: '🐸' },
  { en: 'The chicken', th: 'ไก่', emoji: '🐔' },
  { en: 'The monkey', th: 'ลิง', emoji: '🐒' },
];
const PEOPLE: Named[] = [
  { en: 'She', th: 'เธอ', emoji: '👩' },
  { en: 'He', th: 'เขา', emoji: '👨' },
  { en: 'The monkey', th: 'ลิง', emoji: '🐒' },
];

/** What sits in a wrong hiding place. */
const SURPRISES: Named[] = [
  { en: 'a crab', th: 'ปู', emoji: '🦀' },
  { en: 'a frog', th: 'กบ', emoji: '🐸' },
  { en: 'a sock', th: 'ถุงเท้า', emoji: '🧦' },
  { en: 'a lizard', th: 'จิ้งจก', emoji: '🦎' },
  { en: 'a banana', th: 'กล้วย', emoji: '🍌' },
  { en: 'a snail', th: 'หอยทาก', emoji: '🐌' },
  { en: 'a chicken', th: 'ไก่', emoji: '🐔' },
];

export type Level = { title: string; titleTh: string; preps: Prep[] };

export const LEVELS: Level[] = [
  { title: 'In, on, under', titleTh: 'ใน บน ใต้', preps: ['in', 'on', 'under'] },
  { title: 'Next to', titleTh: 'ข้าง ๆ', preps: ['in', 'on', 'under', 'next to'] },
  { title: 'At', titleTh: 'อยู่ที่ไหน', preps: ['in', 'on', 'under', 'next to', 'at'] },
];

export type Spot = { object: ObjectId; prep: Prep };
export type Question = Spot & { who: Named; options: Prep[] };
export type Round = {
  question: Question;
  thing: Named;
  /** Where the thing really is. */
  target: Spot;
  /** What the other places of the scene hold, by spot key. */
  surprises: Record<string, Named>;
};
export type Game = { objects: ObjectId[]; rounds: Round[] };

export const spotKey = ({ object, prep }: Spot) => `${prep} ${object}`;

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** The places of an object that this level uses. */
export function spotsOf(object: ObjectId, level: number): Spot[] {
  return OBJECTS[object].preps
    .filter((prep) => LEVELS[level].preps.includes(prep))
    .map((prep) => ({ object, prep }));
}

function optionsFor(level: number, answer: Prep): Prep[] {
  if (level < 2) return LEVELS[level].preps;
  // "in the market" and "next to the school" can be right too, so they never stand beside "at".
  if (answer === 'at') return shuffle(['at', 'on', 'under']);
  const other = shuffle((['in', 'on', 'under', 'next to'] as Prep[]).filter((prep) => prep !== answer))[0];
  return shuffle(['at', answer, other]);
}

/** Four different spots, one for each wanted preposition. */
function pickSpots(spots: Spot[], wanted: Prep[]): Spot[] {
  const picked: Spot[] = [];
  for (const prep of wanted) {
    const spot = shuffle(spots).find((candidate) => candidate.prep === prep && !picked.includes(candidate));
    if (spot) picked.push(spot);
  }
  return picked;
}

/** A random scene with four hidden things; every preposition of the level comes up. */
export function makeGame(level: number): Game {
  const town = level === 2;
  const objects = shuffle(
    town
      ? [...shuffle(TOWN).slice(0, 2), ...shuffle(OUTDOORS).slice(0, 2)]
      : [...shuffle(WITH_UNDER).slice(0, 2), ...shuffle(WITH_IN).slice(0, 2)],
  );
  const sceneSpots = objects.flatMap((object) => spotsOf(object, level));
  const wanted: Prep[] = level === 0
    ? ['in', 'on', 'under', shuffle<Prep>(['in', 'on', 'under'])[0]]
    : ['in', 'on', 'under', 'next to'];
  const targets = town
    ? [
        ...sceneSpots.filter((spot) => spot.prep === 'at'),
        ...objects
          .filter((object) => !TOWN.includes(object))
          .map((object) => shuffle(spotsOf(object, level))[0]),
      ]
    : pickSpots(sceneSpots, wanted);

  const askObjects = town ? [...TOWN, ...OUTDOORS] : [...WITH_UNDER, ...WITH_IN];
  const asked = pickSpots(
    askObjects.flatMap((object) => spotsOf(object, level)),
    town ? ['at', 'at', ...shuffle<Prep>(['in', 'on', 'under', 'next to']).slice(0, 2)] : wanted,
  );

  const things = shuffle(THINGS);
  const questions = shuffle(asked);
  return {
    objects,
    rounds: shuffle(targets).map((target, index) => {
      const spot = questions[index];
      const surprises = shuffle(SURPRISES);
      return {
        question: { ...spot, who: shuffle(spot.prep === 'at' ? PEOPLE : ANIMALS)[0], options: optionsFor(level, spot.prep) },
        thing: things[index],
        target,
        surprises: Object.fromEntries(sceneSpots.map((other, i) => [spotKey(other), surprises[i % surprises.length]])),
      };
    }),
  };
}

export const placeText = ({ object, prep }: Spot) => `${prep} ${OBJECTS[object].phrase}`;
export const placeThai = ({ object, prep }: Spot) => `${PREPS[prep].thai}${OBJECTS[object].th}`;

/** The clue: "Your phone is under the bed." */
export const clue = (round: Round) => `Your ${round.thing.en} is ${placeText(round.target)}.`;
export const clueThai = (round: Round) => `${round.thing.th}ของคุณอยู่${placeThai(round.target)}`;

export const answerSentence = (question: Question) => `${question.who.en} is ${placeText(question)}.`;
export const answerThai = (question: Question) => `${question.who.th}อยู่${placeThai(question)}`;

/** Every place the lesson can ask about (Lesson Content page). */
export const ALL_SPOTS: Spot[] = (Object.keys(OBJECTS) as ObjectId[]).flatMap((object) => spotsOf(object, 2));
