// Pictures for the Colors lesson. One is picked at random on each visit (never the
// same one twice in a row).
//
// How a picture is made (public/assets/colors/*.svg, 1024×1536):
// - Every part that gets coloured in is a <g data-color-word="…"> using a word from
//   COLOR_WORDS. When the player answers a question whose answer is that word, all
//   groups with that word are coloured in. Several groups may share a word.
// - Anything else (outlines, eyes, tyres) is outside those groups and always visible.
// - Use 4–6 different colour words, each with at least two questions whose answer is
//   exactly that word (see colorQuestions.ts), so every visit is about the same length.

// Starter keeps to the seven beginner colours. Purple, pink, brown and gray are taught
// later, in Chiang Mai's Color Mixing lesson.
export const COLOR_WORDS = [
  'red',
  'orange',
  'yellow',
  'green',
  'blue',
  'black',
  'white',
] as const;

export type ColorWord = (typeof COLOR_WORDS)[number];

/** Swatch shown in the progress dots once a colour is found. */
export const COLOR_SWATCH: Record<ColorWord, string> = {
  red: '#e8352e',
  orange: '#ff8a1f',
  yellow: '#ffd23f',
  green: '#4caf50',
  blue: '#3a8ee8',
  black: '#2a2a2a',
  white: '#ffffff',
};

/** Thai colour names, shown after the English word. */
export const COLOR_TH: Record<ColorWord, string> = {
  red: 'สีแดง',
  orange: 'สีส้ม',
  yellow: 'สีเหลือง',
  green: 'สีเขียว',
  blue: 'สีน้ำเงิน',
  black: 'สีดำ',
  white: 'สีขาว',
};

/**
 * The three levels, easiest first. Each level colours one picture.
 * - listen: hear the colour, tap the crayon (crayons show the colour and the word).
 * - read: read the word, tap the crayon (crayons show only the colour).
 * - think: answer "What color is a banana?" by picking the word.
 */
export const COLOR_LEVELS = [
  { kind: 'listen', title: 'Listen', titleTh: 'ฟัง' },
  { kind: 'read', title: 'Read', titleTh: 'อ่าน' },
  { kind: 'think', title: 'Think', titleTh: 'คิด' },
] as const;

export type ColorLevelKind = (typeof COLOR_LEVELS)[number]['kind'];

export type ColorPicture = {
  id: string;
  title: string;
  titleTh: string;
  emoji: string;
  src: string;
};

export const COLOR_PICTURES: ColorPicture[] = [
  { id: 'tiger', title: 'tiger', titleTh: 'เสือ', emoji: '🐯', src: '/assets/colors/tiger.svg' },
  { id: 'elephant', title: 'elephant', titleTh: 'ช้าง', emoji: '🐘', src: '/assets/colors/elephant.svg' },
  { id: 'parrot', title: 'parrot', titleTh: 'นกแก้ว', emoji: '🦜', src: '/assets/colors/parrot.svg' },
  { id: 'fish', title: 'clownfish', titleTh: 'ปลาการ์ตูน', emoji: '🐠', src: '/assets/colors/fish.svg' },
  { id: 'butterfly', title: 'butterfly and flower', titleTh: 'ผีเสื้อกับดอกไม้', emoji: '🦋', src: '/assets/colors/butterfly.svg' },
  { id: 'tuk-tuk', title: 'tuk-tuk', titleTh: 'รถตุ๊กตุ๊ก', emoji: '🛺', src: '/assets/colors/tuk-tuk.svg' },
];

const LAST_PICTURE_KEY = 'playland-colors-last-picture';

/** A random picture, avoiding the one played last time and any ids in `exclude` (while any are left). */
export function pickPicture(exclude: readonly string[] = []): ColorPicture {
  let last: string | null = null;
  try {
    last = window.localStorage.getItem(LAST_PICTURE_KEY);
  } catch {
    // Storage blocked (private mode): any picture is fine.
  }
  const choices = COLOR_PICTURES.filter((picture) => picture.id !== last && !exclude.includes(picture.id));
  const pool = choices.length > 0 ? choices : COLOR_PICTURES;
  const picture = pool[Math.floor(Math.random() * pool.length)];
  try {
    window.localStorage.setItem(LAST_PICTURE_KEY, picture.id);
  } catch {
    // Not remembered; the next visit may repeat it, which is harmless.
  }
  return picture;
}

export function isColorWord(value: string | null): value is ColorWord {
  return (COLOR_WORDS as readonly string[]).includes(value ?? '');
}
