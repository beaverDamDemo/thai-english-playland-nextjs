// English content for Night Train (Chiang Mai lesson 6, "Days and Months").
// Carriages are days or months: couple them in the right order, then put passengers with
// their ticket in the right carriage. Also read by the Lesson Content page.

import type { Text } from '../../pattaya/_components/LevelGame';

const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];
function shuffle<T>(items: readonly T[]): T[] {
  return items.map((item) => ({ item, key: Math.random() })).sort((a, b) => a.key - b.key).map(({ item }) => item);
}

/** A day with its Thai colour (Monday is yellow), or a month with a picture. */
export type Entry = Text & { color?: string; emoji?: string };

export const DAYS: Entry[] = [
  { en: 'Monday', th: 'วันจันทร์', color: '#f4c81f' },
  { en: 'Tuesday', th: 'วันอังคาร', color: '#f283b5' },
  { en: 'Wednesday', th: 'วันพุธ', color: '#3fa863' },
  { en: 'Thursday', th: 'วันพฤหัสบดี', color: '#f08a2c' },
  { en: 'Friday', th: 'วันศุกร์', color: '#5fb7ec' },
  { en: 'Saturday', th: 'วันเสาร์', color: '#8b5fc7' },
  { en: 'Sunday', th: 'วันอาทิตย์', color: '#e0453f' },
];
export const MONTHS: Entry[] = [
  { en: 'January', th: 'มกราคม', emoji: '🎆' },
  { en: 'February', th: 'กุมภาพันธ์', emoji: '💝' },
  { en: 'March', th: 'มีนาคม', emoji: '☀️' },
  { en: 'April', th: 'เมษายน', emoji: '💦' },
  { en: 'May', th: 'พฤษภาคม', emoji: '🎒' },
  { en: 'June', th: 'มิถุนายน', emoji: '🌱' },
  { en: 'July', th: 'กรกฎาคม', emoji: '🕯️' },
  { en: 'August', th: 'สิงหาคม', emoji: '💐' },
  { en: 'September', th: 'กันยายน', emoji: '☔' },
  { en: 'October', th: 'ตุลาคม', emoji: '🎃' },
  { en: 'November', th: 'พฤศจิกายน', emoji: '🏮' },
  { en: 'December', th: 'ธันวาคม', emoji: '🎄' },
];

export const LEVELS = [
  { title: 'Days', titleTh: 'วัน' },
  { title: 'Months', titleTh: 'เดือน' },
  { title: 'Tickets', titleTh: 'ตั๋ว' },
];

/** Carriages in the right order. The first is coupled already. */
export type Train = { entries: Entry[]; yard: Entry[] };
export type Ticket = Text & { answer: string; options: string[]; why: Text };
export type Game = { kind: 'order'; trains: Train[] } | { kind: 'tickets'; tickets: Ticket[] };

const at = (list: Entry[], index: number) => list[(index + list.length) % list.length];

/** `count` entries in a row, starting anywhere: after Sunday comes Monday again. */
function makeTrain(list: Entry[], start: number, count: number): Train {
  const entries = Array.from({ length: count }, (_, index) => at(list, start + index));
  return { entries, yard: shuffle(entries.slice(1)) };
}

const FESTIVALS: { en: string; th: string; month: number }[] = [
  { en: 'Songkran is in', th: 'สงกรานต์อยู่ในเดือนอะไร', month: 3 },
  { en: 'Christmas is in', th: 'คริสต์มาสอยู่ในเดือนอะไร', month: 11 },
  { en: 'New Year’s Day is in', th: 'วันขึ้นปีใหม่อยู่ในเดือนอะไร', month: 0 },
  { en: 'Valentine’s Day is in', th: 'วันวาเลนไทน์อยู่ในเดือนอะไร', month: 1 },
  { en: 'Mother’s Day in Thailand is in', th: 'วันแม่ของไทยอยู่ในเดือนอะไร', month: 7 },
  { en: 'Father’s Day in Thailand is in', th: 'วันพ่อของไทยอยู่ในเดือนอะไร', month: 11 },
];
const ON_LINES: Text[] = [
  { en: 'I work ___', th: 'ฉันทำงาน' },
  { en: 'See you ___', th: 'เจอกัน' },
  { en: 'The market is open ___', th: 'ตลาดเปิด' },
  { en: 'We play football ___', th: 'เราเล่นฟุตบอล' },
];
const IN_LINES: Text[] = [
  { en: 'My birthday is ___', th: 'วันเกิดของฉันอยู่ในเดือน' },
  { en: 'I go home ___', th: 'ฉันกลับบ้านเดือน' },
  { en: 'We go to Phuket ___', th: 'เราไปภูเก็ตเดือน' },
];
export const ON: Text = { en: 'on + a day: on Monday', th: 'ใช้ on กับวัน' };
export const IN: Text = { en: 'in + a month: in May', th: 'ใช้ in กับเดือน' };

function nextTo(list: Entry[], after: boolean): Ticket {
  const index = Math.floor(Math.random() * list.length);
  const answer = at(list, index + (after ? 1 : -1));
  const day = list === DAYS;
  const from = at(list, index);
  return {
    en: `The ${day ? 'day' : 'month'} ${after ? 'after' : 'before'} ${from.en}`,
    th: `${day ? 'วัน' : 'เดือน'}${after ? 'ถัดจาก' : 'ก่อน'}${from.th}`,
    answer: answer.en,
    options: shuffle([answer.en, at(list, index + (after ? -1 : 1)).en, at(list, index + (after ? 2 : -2)).en]),
    why: after ? { en: 'after = the next one', th: 'after = ถัดไป' } : { en: 'before = the one in front', th: 'before = ก่อนหน้า' },
  };
}

function onOrIn(line: Text, list: Entry[]): Ticket {
  const entry = pick(list);
  const day = list === DAYS;
  return {
    en: `${line.en} ${entry.en}.`,
    th: `${line.th}${entry.th}`,
    answer: day ? 'on' : 'in',
    options: shuffle(['on', 'in', 'at']),
    why: day ? ON : IN,
  };
}

function makeTickets(): Ticket[] {
  const festival = pick(FESTIVALS);
  const month = MONTHS[festival.month];
  const others = shuffle(MONTHS.filter((entry) => entry !== month)).slice(0, 2);
  const short = pick(DAYS);
  const [first, second] = shuffle([DAYS, MONTHS]);
  return shuffle([
    nextTo(first, true),
    nextTo(second, false),
    { en: `${festival.en} ___.`, th: festival.th, answer: month.en, options: shuffle([month.en, ...others.map((entry) => entry.en)]), why: { en: 'Think of the festival.', th: 'นึกถึงเทศกาลนี้' } },
    {
      en: `“${short.en.slice(0, 3)}” on a calendar`,
      th: 'คำย่อบนปฏิทิน',
      answer: short.en,
      options: shuffle([short.en, ...shuffle(DAYS.filter((entry) => entry !== short)).slice(0, 2).map((entry) => entry.en)]),
      why: { en: 'Look at the first letters.', th: 'ดูตัวอักษรแรก ๆ' },
    },
    onOrIn(pick(ON_LINES), DAYS),
    onOrIn(pick(IN_LINES), MONTHS),
  ]);
}

export function makeGame(level: number): Game {
  if (level === 0) return { kind: 'order', trains: [makeTrain(DAYS, Math.floor(Math.random() * 7), 7)] };
  if (level === 1) {
    const start = Math.floor(Math.random() * 12);
    return { kind: 'order', trains: [makeTrain(MONTHS, start, 6), makeTrain(MONTHS, start + 6, 6)] };
  }
  return { kind: 'tickets', tickets: makeTickets() };
}
