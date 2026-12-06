// Pattaya lesson 4: Places and Directions — the town map and its questions.
//
// The map (all numbers are % of the map's width for x, % of its height for y):
//
//            ~~~~~~~~ sea ~~~~~~~~          the beach (G) is at the end of the road
//   ═══════════════ Beach Road ═══════════════                         y 16
//        L     E  ║  F     O                 L / O: north of the 2nd crossroads
//   ══════════════╬══════════════  2nd crossroads                      y 40
//        M     C  ║  D     N                 M / N: south of the 2nd crossroads
//        H        ║        K                 H / K: north of the 1st crossroads
//   ══════════════╬══════════════  1st crossroads                      y 66
//        I     A  ║  B     J                 I / J: south of the 1st crossroads
//                 ●  You are here (facing up the main road)
//
// You always start at the bottom facing up, so "left" first means the left of the screen.
// After a turn it changes: turn left and you face ←, so your right is the top of the map.
// Every slot's directions follow from the layout, so each one leads to exactly one place.

export type Place = { id: string; en: string; th: string; emoji: string };

/** Places shuffled onto the 14 buildings each game (the beach is always at the end of the road). */
export const PLACES: Place[] = [
  { id: 'bank', en: 'bank', th: 'ธนาคาร', emoji: '🏦' },
  { id: 'hospital', en: 'hospital', th: 'โรงพยาบาล', emoji: '🏥' },
  { id: 'police', en: 'police station', th: 'สถานีตำรวจ', emoji: '👮' },
  { id: 'post', en: 'post office', th: 'ที่ทำการไปรษณีย์', emoji: '📮' },
  { id: 'pharmacy', en: 'pharmacy', th: 'ร้านขายยา', emoji: '💊' },
  { id: 'school', en: 'school', th: 'โรงเรียน', emoji: '🏫' },
  { id: 'temple', en: 'temple', th: 'วัด', emoji: '🛕' },
  { id: 'market', en: 'market', th: 'ตลาด', emoji: '🛒' },
  { id: 'hotel', en: 'hotel', th: 'โรงแรม', emoji: '🏨' },
  { id: 'restaurant', en: 'restaurant', th: 'ร้านอาหาร', emoji: '🍜' },
  { id: 'cafe', en: 'café', th: 'ร้านกาแฟ', emoji: '☕' },
  { id: 'cinema', en: 'cinema', th: 'โรงภาพยนตร์', emoji: '🎬' },
  { id: 'park', en: 'park', th: 'สวนสาธารณะ', emoji: '🌳' },
  { id: 'bus', en: 'bus station', th: 'สถานีขนส่ง', emoji: '🚌' },
  { id: 'petrol', en: 'petrol station', th: 'ปั๊มน้ำมัน', emoji: '⛽' },
  { id: 'library', en: 'library', th: 'ห้องสมุด', emoji: '📚' },
  { id: 'bakery', en: 'bakery', th: 'ร้านเบเกอรี่', emoji: '🥐' },
];

export const BEACH: Place = { id: 'beach', en: 'beach', th: 'ชายหาด', emoji: '🏖️' };

export type Point = { x: number; y: number };

/** Road centre lines. */
export const ROADS = {
  mainX: 50,
  cross1Y: 66,
  cross2Y: 40,
  beachY: 16,
  startY: 91,
  width: 7,
} as const;

export const START: Point = { x: ROADS.mainX, y: ROADS.startY };

export type SlotId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H' | 'I' | 'J' | 'K' | 'L' | 'M' | 'N' | 'O';

export type Slot = {
  id: SlotId;
  /** Centre of the building. */
  pos: Point;
  /** How to get there from the start. */
  directions: string;
  directionsTh: string;
  /** Shown after a wrong answer, next to the walker showing the way. */
  why: string;
  /** Where the walker goes (along the roads). */
  route: Point[];
  /** The building across the road, facing this one. */
  opposite?: SlotId;
};

const { mainX, cross1Y, cross2Y, beachY } = ROADS;
const INNER = 15; // distance of the buildings on the main road from its centre
const OUTER = 37; // distance of the buildings on the side streets from the main road
const NEAR = 7.5; // distance of a building's centre from the road it faces (y)

const toCross1 = [START, { x: mainX, y: cross1Y }];
const toCross2 = [START, { x: mainX, y: cross2Y }];

const LEFT_TURN_WHY = 'Turn left and you face ←, so your right is the top of the map and your left is the bottom.';
const RIGHT_TURN_WHY = 'Turn right and you face →, so your left is the top of the map and your right is the bottom.';

export const SLOTS: Slot[] = [
  {
    id: 'A',
    pos: { x: mainX - INNER, y: cross1Y + 16 },
    directions: "Go straight on. It's on your left, before the first crossroads.",
    directionsTh: 'เดินตรงไป อยู่ทางซ้ายมือ ก่อนถึงสี่แยกแรก',
    why: "Don't turn. Before the first crossroads, your left is the left of the map.",
    route: [START, { x: mainX, y: cross1Y + 16 }],
    opposite: 'B',
  },
  {
    id: 'B',
    pos: { x: mainX + INNER, y: cross1Y + 16 },
    directions: "Go straight on. It's on your right, before the first crossroads.",
    directionsTh: 'เดินตรงไป อยู่ทางขวามือ ก่อนถึงสี่แยกแรก',
    why: "Don't turn. Before the first crossroads, your right is the right of the map.",
    route: [START, { x: mainX, y: cross1Y + 16 }],
    opposite: 'A',
  },
  {
    id: 'C',
    pos: { x: mainX - INNER, y: (cross1Y + cross2Y) / 2 },
    directions: "Go straight on at the first crossroads. It's on your left, before the second crossroads.",
    directionsTh: 'ตรงไปผ่านสี่แยกแรก อยู่ทางซ้ายมือ ก่อนถึงสี่แยกที่สอง',
    why: 'Go across the first crossroads (no turn). It is between the two crossroads, on the left.',
    route: [START, { x: mainX, y: (cross1Y + cross2Y) / 2 }],
    opposite: 'D',
  },
  {
    id: 'D',
    pos: { x: mainX + INNER, y: (cross1Y + cross2Y) / 2 },
    directions: "Go straight on at the first crossroads. It's on your right, before the second crossroads.",
    directionsTh: 'ตรงไปผ่านสี่แยกแรก อยู่ทางขวามือ ก่อนถึงสี่แยกที่สอง',
    why: 'Go across the first crossroads (no turn). It is between the two crossroads, on the right.',
    route: [START, { x: mainX, y: (cross1Y + cross2Y) / 2 }],
    opposite: 'C',
  },
  {
    id: 'E',
    pos: { x: mainX - INNER, y: (cross2Y + beachY) / 2 },
    directions: "Go straight on at both crossroads. It's on your left.",
    directionsTh: 'ตรงไปผ่านสี่แยกทั้งสองแห่ง อยู่ทางซ้ายมือ',
    why: 'Go across both crossroads (no turns). It is after the second one, on the left.',
    route: [START, { x: mainX, y: (cross2Y + beachY) / 2 }],
    opposite: 'F',
  },
  {
    id: 'F',
    pos: { x: mainX + INNER, y: (cross2Y + beachY) / 2 },
    directions: "Go straight on at both crossroads. It's on your right.",
    directionsTh: 'ตรงไปผ่านสี่แยกทั้งสองแห่ง อยู่ทางขวามือ',
    why: 'Go across both crossroads (no turns). It is after the second one, on the right.',
    route: [START, { x: mainX, y: (cross2Y + beachY) / 2 }],
    opposite: 'E',
  },
  {
    id: 'G',
    pos: { x: mainX, y: 5 },
    directions: "Go straight on to the end of the road. It's in front of you.",
    directionsTh: 'เดินตรงไปจนสุดถนน อยู่ตรงหน้าคุณ',
    why: 'Go straight to the end of the road: what you see in front of you is the beach.',
    route: [START, { x: mainX, y: beachY }],
  },
  {
    id: 'H',
    pos: { x: mainX - OUTER, y: cross1Y - NEAR },
    directions: "Take the first left. It's on your right.",
    directionsTh: 'เลี้ยวซ้ายที่สี่แยกแรก อยู่ทางขวามือ',
    why: LEFT_TURN_WHY,
    route: [...toCross1, { x: mainX - OUTER, y: cross1Y }],
    opposite: 'I',
  },
  {
    id: 'I',
    pos: { x: mainX - OUTER, y: cross1Y + NEAR },
    directions: "Take the first left. It's on your left.",
    directionsTh: 'เลี้ยวซ้ายที่สี่แยกแรก อยู่ทางซ้ายมือ',
    why: LEFT_TURN_WHY,
    route: [...toCross1, { x: mainX - OUTER, y: cross1Y }],
    opposite: 'H',
  },
  {
    id: 'J',
    pos: { x: mainX + OUTER, y: cross1Y + NEAR },
    directions: "Take the first right. It's on your right.",
    directionsTh: 'เลี้ยวขวาที่สี่แยกแรก อยู่ทางขวามือ',
    why: RIGHT_TURN_WHY,
    route: [...toCross1, { x: mainX + OUTER, y: cross1Y }],
    opposite: 'K',
  },
  {
    id: 'K',
    pos: { x: mainX + OUTER, y: cross1Y - NEAR },
    directions: "Take the first right. It's on your left.",
    directionsTh: 'เลี้ยวขวาที่สี่แยกแรก อยู่ทางซ้ายมือ',
    why: RIGHT_TURN_WHY,
    route: [...toCross1, { x: mainX + OUTER, y: cross1Y }],
    opposite: 'J',
  },
  {
    id: 'L',
    pos: { x: mainX - OUTER, y: cross2Y - NEAR },
    directions: "Take the second left. It's on your right.",
    directionsTh: 'เลี้ยวซ้ายที่สี่แยกที่สอง อยู่ทางขวามือ',
    why: LEFT_TURN_WHY,
    route: [...toCross2, { x: mainX - OUTER, y: cross2Y }],
    opposite: 'M',
  },
  {
    id: 'M',
    pos: { x: mainX - OUTER, y: cross2Y + NEAR },
    directions: "Take the second left. It's on your left.",
    directionsTh: 'เลี้ยวซ้ายที่สี่แยกที่สอง อยู่ทางซ้ายมือ',
    why: LEFT_TURN_WHY,
    route: [...toCross2, { x: mainX - OUTER, y: cross2Y }],
    opposite: 'L',
  },
  {
    id: 'N',
    pos: { x: mainX + OUTER, y: cross2Y + NEAR },
    directions: "Take the second right. It's on your right.",
    directionsTh: 'เลี้ยวขวาที่สี่แยกที่สอง อยู่ทางขวามือ',
    why: RIGHT_TURN_WHY,
    route: [...toCross2, { x: mainX + OUTER, y: cross2Y }],
    opposite: 'O',
  },
  {
    id: 'O',
    pos: { x: mainX + OUTER, y: cross2Y - NEAR },
    directions: "Take the second right. It's on your left.",
    directionsTh: 'เลี้ยวขวาที่สี่แยกที่สอง อยู่ทางซ้ายมือ',
    why: RIGHT_TURN_WHY,
    route: [...toCross2, { x: mainX + OUTER, y: cross2Y }],
    opposite: 'N',
  },
];

export const getSlot = (id: SlotId): Slot => SLOTS.find((slot) => slot.id === id)!;

export const OPPOSITE_WHY = 'Opposite = on the other side of the road, facing it (ตรงข้าม).';

export type Town = Record<SlotId, Place>;

export type Question =
  /** Read the directions, tap the place. */
  | { kind: 'follow'; target: SlotId }
  /** Tap the place opposite another one. */
  | { kind: 'opposite'; from: SlotId; target: SlotId }
  /** A place is highlighted: pick the directions that lead there. */
  | { kind: 'say'; target: SlotId; options: SlotId[] };

function shuffle<T>(items: T[]): T[] {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** A new town: the 14 buildings get random places, and the beach is at the end of the road. */
export function makeTown(): Town {
  const places = shuffle(PLACES);
  const town = { G: BEACH } as Town;
  SLOTS.filter((slot) => slot.id !== 'G').forEach((slot, i) => {
    town[slot.id] = places[i];
  });
  return town;
}

/** 8 questions: 4 follow-the-directions, 2 opposite, 2 give-the-directions, in a mixed order. */
export function makeQuestions(): Question[] {
  const ids = shuffle(SLOTS.map((slot) => slot.id));
  const follow = ids.slice(0, 4).map((target): Question => ({ kind: 'follow', target }));

  const withOpposite = shuffle(SLOTS.filter((slot) => slot.opposite));
  const opposite = withOpposite
    .slice(0, 2)
    .map((slot): Question => ({ kind: 'opposite', from: slot.id, target: slot.opposite! }));

  // Give-the-directions: the wrong options include the easiest mix-up, the same way
  // with the other side (that is the building opposite).
  const say = shuffle(SLOTS.filter((slot) => slot.id !== 'G'))
    .slice(0, 2)
    .map((slot): Question => {
      const others = shuffle(SLOTS.filter((other) => other.id !== slot.id && other.id !== slot.opposite));
      const wrong = [...(slot.opposite ? [slot.opposite] : []), ...others.map((other) => other.id)].slice(0, 3);
      return { kind: 'say', target: slot.id, options: shuffle([slot.id, ...wrong]) };
    });

  // Keep the first question an easy one to start.
  const rest = shuffle([...follow.slice(1), ...opposite, ...say]);
  return [follow[0], ...rest];
}
