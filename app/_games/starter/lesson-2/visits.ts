// Knock Knock! — the greetings a beginner learns, and the visits that use them.
// Each visit offers 2–3 phrases and exactly ONE of them fits the situation, so the
// player never has to guess between two correct answers (e.g. Hello and Hi are never
// offered together).

export type PhraseId =
  | 'hello'
  | 'hi'
  | 'goodbye'
  | 'bye'
  | 'good-morning'
  | 'good-night'
  | 'thank-you';

/** `when` is the situation the phrase fits, shown on the Lesson Content page. */
export type Phrase = { en: string; th: string; emoji: string; when: string };

export const PHRASES: Record<PhraseId, Phrase> = {
  hello: { en: 'Hello!', th: 'สวัสดี', emoji: '👋', when: 'a friend arrives' },
  hi: { en: 'Hi!', th: 'หวัดดี', emoji: '🙌', when: 'a friend says Hi first (casual hello)' },
  goodbye: { en: 'Goodbye!', th: 'ลาก่อน', emoji: '👋', when: 'a friend leaves' },
  bye: { en: 'Bye!', th: 'บ๊ายบาย', emoji: '✋', when: 'friends leave (casual goodbye)' },
  'good-morning': { en: 'Good morning!', th: 'สวัสดีตอนเช้า', emoji: '🌅', when: 'meeting someone in the morning' },
  'good-night': { en: 'Good night!', th: 'ราตรีสวัสดิ์', emoji: '🌙', when: 'at bedtime' },
  'thank-you': { en: 'Thank you!', th: 'ขอบคุณ', emoji: '🙏', when: 'getting a present' },
};

/** Phrases in the order they are first met, for the Lesson Content page. */
export const PHRASE_ORDER: PhraseId[] = [
  'good-morning',
  'thank-you',
  'goodbye',
  'hello',
  'hi',
  'bye',
  'good-night',
];

export type Phase = 'morning' | 'afternoon' | 'night';

export const PHASES: Record<Phase, { en: string; th: string; emoji: string }> = {
  morning: { en: 'Morning', th: 'ตอนเช้า', emoji: '🌅' },
  afternoon: { en: 'Afternoon', th: 'ตอนบ่าย', emoji: '☀️' },
  night: { en: 'Night', th: 'ตอนกลางคืน', emoji: '🌙' },
};

/** What the friend at the door is doing; the scene shows a matching clue. */
export type Situation = 'arrive' | 'leave' | 'gift' | 'says-hi' | 'bedtime';

export type Visit = {
  phase: Phase;
  situation: Situation;
  /** One or more friend emoji standing at the door. */
  friends: string[];
  /** What is happening, in very simple English (never gives the answer away). */
  scene: { en: string; th: string };
  /** A present the friend brings (gift visits only). */
  gift?: string;
  answer: PhraseId;
  /** Shown in this order; includes the answer. */
  options: PhraseId[];
  /** What the friend says back after the right answer. */
  reply: { en: string; th: string };
  /** Sticker earned for this visit. */
  sticker: string;
};

/** Friends say this back after "Thank you!" (heard and shown, never one of the choices). */
export const WELCOME = { en: "You're welcome!", th: 'ไม่เป็นไรจ้ะ' };

export const VISITS: Visit[] = [
  // 🌅 Morning
  {
    phase: 'morning',
    situation: 'arrive',
    friends: ['🐰'],
    scene: { en: 'The sun is up. Bunny comes to play.', th: 'พระอาทิตย์ขึ้นแล้ว กระต่ายมาเล่นด้วย' },
    answer: 'good-morning',
    options: ['good-morning', 'good-night'],
    reply: { en: 'Good morning!', th: 'สวัสดีตอนเช้า!' },
    sticker: '🐰',
  },
  {
    phase: 'morning',
    situation: 'gift',
    friends: ['🐰'],
    gift: '🌷',
    scene: { en: 'Bunny has a flower for you.', th: 'กระต่ายมีดอกไม้ให้เธอ' },
    answer: 'thank-you',
    options: ['goodbye', 'thank-you'],
    reply: WELCOME,
    sticker: '🌷',
  },
  {
    phase: 'morning',
    situation: 'leave',
    friends: ['🐰'],
    scene: { en: 'Bunny goes home.', th: 'กระต่ายกลับบ้านแล้ว' },
    answer: 'goodbye',
    options: ['hello', 'goodbye', 'thank-you'],
    reply: { en: 'Goodbye!', th: 'ลาก่อนนะ!' },
    sticker: '🎒',
  },

  // ☀️ Afternoon
  {
    phase: 'afternoon',
    situation: 'arrive',
    friends: ['🐱'],
    scene: { en: 'Kitten comes to visit.', th: 'ลูกแมวมาเที่ยวบ้าน' },
    answer: 'hello',
    options: ['goodbye', 'good-night', 'hello'],
    reply: { en: 'Hello!', th: 'สวัสดี!' },
    sticker: '🐱',
  },
  {
    phase: 'afternoon',
    situation: 'says-hi',
    friends: ['🐶'],
    scene: { en: 'Puppy says “Hi!” Say it back!', th: 'ลูกหมาพูดว่า Hi! พูดตอบกลับสิ' },
    answer: 'hi',
    options: ['hi', 'thank-you', 'good-night'],
    reply: { en: "Hi! Let's play!", th: 'หวัดดี! มาเล่นกัน!' },
    sticker: '🐶',
  },
  {
    phase: 'afternoon',
    situation: 'gift',
    friends: ['🐶'],
    gift: '🎾',
    scene: { en: 'Puppy has a ball for you.', th: 'ลูกหมามีลูกบอลให้เธอ' },
    answer: 'thank-you',
    options: ['good-morning', 'bye', 'thank-you'],
    reply: WELCOME,
    sticker: '🎾',
  },
  {
    phase: 'afternoon',
    situation: 'leave',
    friends: ['🐱', '🐶'],
    scene: { en: 'Kitten and Puppy go home.', th: 'ลูกแมวกับลูกหมากลับบ้านแล้ว' },
    answer: 'bye',
    options: ['hi', 'bye', 'good-morning'],
    reply: { en: 'Bye-bye!', th: 'บ๊ายบาย!' },
    sticker: '🏡',
  },

  // 🌙 Night
  {
    phase: 'night',
    situation: 'bedtime',
    friends: ['🐼'],
    scene: { en: 'It is night. Panda is sleepy.', th: 'กลางคืนแล้ว แพนด้าง่วงนอน' },
    answer: 'good-night',
    options: ['good-morning', 'hello', 'good-night'],
    reply: { en: 'Good night! Sleep well!', th: 'ราตรีสวัสดิ์! หลับฝันดีนะ!' },
    sticker: '🐼',
  },
];
