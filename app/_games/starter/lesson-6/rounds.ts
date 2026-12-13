// Number Magnets: random questions. Plain data (no React), so the server can import
// STAGE_COUNT to check saved progress.

export type NumberEntry = { value: number; en: string; th: string };

/** Levels in the lesson; each builds one of three objects, picked at random (stages.tsx). */
export const STAGE_COUNT = 4;

/**
 * 'read': the numeral is shown, the magnets show words.
 * 'listen': the word is spoken, the magnets show numerals.
 */
export type QuestionMode = 'read' | 'listen';
export type Question = { target: NumberEntry; mode: QuestionMode; options: NumberEntry[] };

const EN_ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const EN_TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const TH_DIGITS = ['', 'หนึ่ง', 'สอง', 'สาม', 'สี่', 'ห้า', 'หก', 'เจ็ด', 'แปด', 'เก้า'];

function englishUnder100(value: number): string {
  if (value < 10) return EN_ONES[value];
  if (value < 20) return EN_TEENS[value - 10];
  const ones = value % 10;
  return ones ? `${EN_TENS[Math.floor(value / 10)]}-${EN_ONES[ones]}` : EN_TENS[value / 10];
}

/** English and Thai words for 1–1000, written the way the lesson's lists write them. */
export function numberEntry(value: number): NumberEntry {
  if (value === 1000) return { value, en: 'one thousand', th: 'หนึ่งพัน' };
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  const en = [hundreds ? `${EN_ONES[hundreds]} hundred` : '', rest ? englishUnder100(rest) : '']
    .filter(Boolean)
    .join(' ');

  const tens = Math.floor(rest / 10);
  const ones = rest % 10;
  let th = hundreds ? `${TH_DIGITS[hundreds]}ร้อย` : '';
  if (tens === 1) th += 'สิบ';
  else if (tens === 2) th += 'ยี่สิบ';
  else if (tens > 2) th += `${TH_DIGITS[tens]}สิบ`;
  // A one after tens or hundreds is เอ็ด (สิบเอ็ด, ร้อยเอ็ด).
  if (ones) th += ones === 1 && value > 10 ? 'เอ็ด' : TH_DIGITS[ones];
  return { value, en, th };
}

/** Numbers that are easy to mix up with `value`, most confusing first. */
function confusables(value: number): number[] {
  const found: number[] = [];
  // Teen / ty: thirteen and thirty sound alike.
  if (value >= 13 && value <= 19) found.push((value - 10) * 10);
  if (value >= 30 && value <= 90 && value % 10 === 0) found.push(value / 10 + 10);
  // Hundreds and tens: two hundred / twenty.
  if (value % 100 === 0 && value < 1000) found.push(value / 10);
  if (value % 10 === 0 && value < 100) found.push(value * 10);
  // Swapped digits: thirty-five / fifty-three.
  if (value >= 21 && value <= 99 && value % 10 !== 0) {
    const swapped = (value % 10) * 10 + Math.floor(value / 10);
    if (swapped !== value) found.push(swapped);
  }
  // Neighbours.
  found.push(value + 1, value - 1);
  if (value > 20) found.push(value + 10, value - 10);
  return found.filter((item) => item >= 1 && item <= 1000);
}

function shuffle<T>(items: readonly T[]): T[] {
  const list = [...items];
  for (let index = list.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

const OPTION_COUNT = 4;

function optionsFor(target: NumberEntry, stageNumbers: NumberEntry[]): NumberEntry[] {
  const values = new Set<number>([target.value]);
  // Up to two tricky ones, then the rest from this level's numbers.
  for (const value of confusables(target.value).slice(0, 4)) {
    if (values.size >= 3) break;
    if (Math.random() < 0.8) values.add(value);
  }
  for (const entry of shuffle(stageNumbers)) {
    if (values.size >= OPTION_COUNT) break;
    values.add(entry.value);
  }
  const byValue = new Map(stageNumbers.map((entry) => [entry.value, entry]));
  return shuffle([...values]).map((value) => byValue.get(value) ?? numberEntry(value));
}

/**
 * One question per number of the level, in random order. The first two are always
 * 'read' (how the game starts); the rest are half 'read', half 'listen', mixed.
 */
export function makeQuestions(stageNumbers: NumberEntry[]): Question[] {
  const later = shuffle(
    stageNumbers.slice(2).map((_, index) => (index % 2 === 0 ? 'listen' : 'read') as QuestionMode),
  );
  const modes: QuestionMode[] = ['read', 'read', ...later];
  return shuffle(stageNumbers).map((target, index) => ({
    target,
    mode: modes[index],
    options: optionsFor(target, stageNumbers),
  }));
}
