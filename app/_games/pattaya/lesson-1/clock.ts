// English content for Clock Tower (Pattaya lesson 1, "Telling Time").
// A sign says when something happens; the learner turns the clock to that time.
// Also read by the Lesson Content page.

import type { Text } from '../_components/LevelGame';

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
function shuffle<T>(items: readonly T[]): T[] {
  return items.map((item) => ({ item, key: Math.random() })).sort((a, b) => a.key - b.key).map(({ item }) => item);
}

const HOUR_WORDS = ['twelve', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven'];
export const HALF_DAY = 720;
const wrap = (value: number, size: number) => ((value % size) + size) % size;

/** 450 minutes -> "half past seven". Quarter hours only. */
export function timeWords(minutes: number): string {
  const time = wrap(minutes, HALF_DAY);
  const hour = Math.floor(time / 60);
  const minute = time % 60;
  if (minute === 0) return `${HOUR_WORDS[hour]} o’clock`;
  if (minute === 15) return `quarter past ${HOUR_WORDS[hour]}`;
  if (minute === 30) return `half past ${HOUR_WORDS[hour]}`;
  return `quarter to ${HOUR_WORDS[(hour + 1) % 12]}`;
}

/** 450 -> "7:30". */
export function timeDigits(minutes: number): string {
  const time = wrap(minutes, HALF_DAY);
  return `${Math.floor(time / 60) || 12}:${String(time % 60).padStart(2, '0')}`;
}

/** Minutes since midnight -> "19:30". */
export function time24(minutes: number): string {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

/** Something that happens at a sensible hour, `from`–`to` on the 24-hour clock. */
type Happening = Text & { emoji: string; from: number; to: number };

const HAPPENINGS: Happening[] = [
  { en: 'The market opens', th: 'ตลาดเปิด', emoji: '🛒', from: 6, to: 8 },
  { en: 'We get up', th: 'เราตื่นนอน', emoji: '🛏️', from: 6, to: 8 },
  { en: 'The café opens', th: 'ร้านกาแฟเปิด', emoji: '☕', from: 7, to: 9 },
  { en: 'School starts', th: 'โรงเรียนเริ่มเรียน', emoji: '🏫', from: 8, to: 9 },
  { en: 'The boat leaves', th: 'เรือออก', emoji: '⛵', from: 9, to: 11 },
  { en: 'The bus comes', th: 'รถเมล์มา', emoji: '🚌', from: 8, to: 11 },
  { en: 'The massage starts', th: 'การนวดเริ่ม', emoji: '💆', from: 14, to: 17 },
  { en: 'The pool closes', th: 'สระว่ายน้ำปิด', emoji: '🏊', from: 17, to: 19 },
  { en: 'Dinner is ready', th: 'อาหารเย็นพร้อม', emoji: '🍲', from: 18, to: 20 },
  { en: 'The show starts', th: 'การแสดงเริ่ม', emoji: '🎭', from: 19, to: 21 },
  { en: 'The party starts', th: 'งานปาร์ตี้เริ่ม', emoji: '🎉', from: 19, to: 22 },
  { en: 'The shop closes', th: 'ร้านปิด', emoji: '🏪', from: 20, to: 22 },
];
const NOON: (Text & { emoji: string })[] = [
  { en: 'Lunch is', th: 'อาหารกลางวันตอน', emoji: '🍱' },
  { en: 'The bus leaves', th: 'รถบัสออก', emoji: '🚌' },
];
const MIDNIGHT: (Text & { emoji: string })[] = [
  { en: 'The bar closes', th: 'บาร์ปิด', emoji: '🍹' },
  { en: 'The fireworks start', th: 'พลุเริ่ม', emoji: '🎆' },
];

export const LEVELS = [
  { title: 'Half past', titleTh: 'ครึ่ง' },
  { title: 'Quarter', titleTh: '15 นาที' },
  { title: 'AM / PM', titleTh: 'เช้า / ค่ำ' },
];

export type Round = {
  /** "The market opens at" */
  before: string;
  /** "half past seven", "7:30 PM", "19:30" or "noon" */
  time: string;
  th: string;
  emoji: string;
  /** Minutes since midnight. */
  target: number;
  /** Where the hands stand at first. */
  start: number;
  /** What the time words mean, shown after a wrong ring. */
  rule: Text;
};

export const RULES = {
  oclock: { en: 'o’clock = the long hand is on 12', th: 'o’clock = เข็มยาวชี้เลข 12' },
  half: { en: 'half past = 30 minutes after', th: 'half past = เลยมา 30 นาที' },
  past: { en: 'quarter past = 15 minutes after', th: 'quarter past = เลยมา 15 นาที' },
  to: { en: 'quarter to = 15 minutes before', th: 'quarter to = อีก 15 นาทีจะถึง' },
  ampm: { en: 'AM = morning · PM = after 12 noon', th: 'AM = ก่อนเที่ยง · PM = หลังเที่ยง' },
  h24: { en: '13:00 or more: take away 12. It is PM.', th: 'ตั้งแต่ 13:00 ให้ลบ 12 และเป็น PM' },
  noon: { en: 'noon = 12 PM, in the middle of the day', th: 'noon = เที่ยงวัน (12 PM)' },
  midnight: { en: 'midnight = 12 AM, at night', th: 'midnight = เที่ยงคืน (12 AM)' },
} satisfies Record<string, Text>;

const wordRule = (minute: number) => [RULES.oclock, RULES.past, RULES.half, RULES.to][minute / 15];

function makeRound(line: Text, emoji: string, target: number, time: string, rule: Text): Round {
  const away = pick([-165, -135, -90, -75, 75, 90, 135, 165]);
  return { before: `${line.en} at`, time, th: line.th, emoji, target, start: wrap(target + away, HALF_DAY), rule };
}

function atMinute(happening: Happening, minute: number): number {
  return (happening.from + Math.floor(Math.random() * (happening.to - happening.from))) * 60 + minute;
}

export function makeRounds(level: number): Round[] {
  const things = shuffle(HAPPENINGS);
  if (level < 2) {
    return shuffle(level === 0 ? [0, 0, 30, 30] : [15, 15, 45, 45]).map((minute, index) => {
      const target = atMinute(things[index], minute);
      return makeRound(things[index], things[index].emoji, target, timeWords(target), wordRule(minute));
    });
  }
  const morning = things.find((thing) => thing.to <= 12)!;
  const [evening, late] = things.filter((thing) => thing.from >= 13);
  const am = atMinute(morning, pick([0, 30]));
  const pm = atMinute(evening, pick([0, 30]));
  const pm24 = atMinute(late, pick([0, 30]));
  const isNoon = Math.random() < 0.5;
  const twelve = pick(isNoon ? NOON : MIDNIGHT);
  return [
    ...shuffle([
      makeRound(morning, morning.emoji, am, `${timeDigits(am)} AM`, RULES.ampm),
      makeRound(evening, evening.emoji, pm, `${timeDigits(pm)} PM`, RULES.ampm),
    ]),
    makeRound(late, late.emoji, pm24, time24(pm24), RULES.h24),
    isNoon
      ? makeRound(twelve, twelve.emoji, HALF_DAY, 'noon', RULES.noon)
      : makeRound(twelve, twelve.emoji, 0, 'midnight', RULES.midnight),
  ];
}
