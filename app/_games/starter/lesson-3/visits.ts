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
export type Situation = 'arrive' | 'leave' | 'gift' | 'bedtime';

export type Visit = {
  phase: Phase;
  situation: Situation;
  /** One or more friend emoji standing at the door. */
  friends: string[];
  /** What is happening, in very simple English (never gives the answer away). */
  scene: { en: string; th: string };
  /** A present the friend brings (gift visits only). */
  gift?: string;
  /** Listening visit: the friend speaks this phrase first and the player says it back. */
  says?: PhraseId;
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

/** How many friends knock in one day: 3 in the morning, 4 in the afternoon, 1 at night. */
export const VISITS_PER_DAY = 8;

type Friend = { emoji: string; en: string; th: string };

const FRIENDS: Friend[] = [
  { emoji: '🐰', en: 'Bunny', th: 'กระต่าย' },
  { emoji: '🐱', en: 'Kitten', th: 'ลูกแมว' },
  { emoji: '🐶', en: 'Puppy', th: 'ลูกหมา' },
  { emoji: '🐼', en: 'Panda', th: 'แพนด้า' },
  { emoji: '🐥', en: 'Duckling', th: 'ลูกเป็ด' },
  { emoji: '🐷', en: 'Piggy', th: 'ลูกหมู' },
  { emoji: '🦊', en: 'Fox', th: 'สุนัขจิ้งจอก' },
  { emoji: '🐻', en: 'Bear', th: 'หมี' },
  { emoji: '🐵', en: 'Monkey', th: 'ลิง' },
  { emoji: '🐨', en: 'Koala', th: 'โคอาล่า' },
  { emoji: '🐸', en: 'Frog', th: 'กบ' },
];

const GIFTS = [
  { emoji: '🌷', en: 'a flower', th: 'ดอกไม้' },
  { emoji: '🎾', en: 'a ball', th: 'ลูกบอล' },
  { emoji: '🍎', en: 'an apple', th: 'แอปเปิล' },
  { emoji: '🎈', en: 'a balloon', th: 'ลูกโป่ง' },
  { emoji: '🍪', en: 'a cookie', th: 'คุกกี้' },
  { emoji: '🧸', en: 'a teddy bear', th: 'ตุ๊กตาหมี' },
];

/** What the friend answers when the player says each phrase. */
const REPLIES: Record<PhraseId, { en: string; th: string }> = {
  'good-morning': { en: 'Good morning!', th: 'สวัสดีตอนเช้า!' },
  hello: { en: 'Hello!', th: 'สวัสดี!' },
  hi: { en: "Hi! Let's play!", th: 'หวัดดี! มาเล่นกัน!' },
  'thank-you': WELCOME,
  goodbye: { en: 'Goodbye!', th: 'ลาก่อนนะ!' },
  bye: { en: 'Bye-bye!', th: 'บ๊ายบาย!' },
  'good-night': { en: 'Good night! Sleep well!', th: 'ราตรีสวัสดิ์! หลับฝันดีนะ!' },
};

/** After a listening visit the friend has already said the phrase, so they say something new. */
const LISTEN_REPLIES: Record<Situation, { en: string; th: string }> = {
  arrive: { en: "Let's play!", th: 'มาเล่นกัน!' },
  leave: { en: 'See you!', th: 'เจอกันใหม่นะ!' },
  bedtime: { en: 'Sleep well!', th: 'หลับฝันดีนะ!' },
  gift: WELCOME,
};

/**
 * Phrases that would ALSO be right in this moment. They are never offered next to the
 * answer, so there is always exactly one right choice.
 */
function alsoRight(answer: PhraseId, phase: Phase): PhraseId[] {
  switch (answer) {
    case 'hello':
    case 'hi':
    case 'good-morning':
      return phase === 'morning' ? ['hello', 'hi', 'good-morning'] : ['hello', 'hi'];
    case 'goodbye':
    case 'bye':
      return ['goodbye', 'bye'];
    default:
      return [answer];
  }
}

/** Wrong answers that are close: the wrong time of day, or the wrong direction. */
function tricky(answer: PhraseId, phase: Phase): PhraseId[] {
  switch (answer) {
    case 'good-morning':
      return ['good-night'];
    case 'hello':
    case 'hi':
      return phase === 'morning' ? ['goodbye', 'bye'] : ['goodbye', 'bye', 'good-morning'];
    case 'goodbye':
    case 'bye':
      return ['hello', 'hi'];
    case 'good-night':
      return ['good-morning'];
    default:
      return [];
  }
}

/** Phrases that must never be offered: nobody says goodbye to a friend who is going to bed here. */
function neverOffered(situation: Situation): PhraseId[] {
  return situation === 'bedtime' ? ['goodbye', 'bye'] : [];
}

function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const other = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[other]] = [copy[other], copy[index]];
  }
  return copy;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function makeOptions(answer: PhraseId, phase: Phase, situation: Situation, count: number): PhraseId[] {
  const banned = new Set<PhraseId>([...alsoRight(answer, phase), ...neverOffered(situation)]);
  const allowed = PHRASE_ORDER.filter((id) => !banned.has(id));
  const close = shuffle(tricky(answer, phase).filter((id) => allowed.includes(id)));
  const wrong: PhraseId[] = close.slice(0, 1);
  for (const id of shuffle(allowed)) {
    if (wrong.length >= count - 1) break;
    // Hello and Hi (or Goodbye and Bye) side by side would only differ in style; keep one.
    if (wrong.includes(id) || wrong.some((other) => alsoRight(other, 'afternoon').includes(id))) continue;
    wrong.push(id);
  }
  return shuffle([answer, ...wrong]);
}

function names(friends: Friend[]): { en: string; th: string } {
  return {
    en: friends.map((friend) => friend.en).join(' and '),
    th: friends.map((friend) => friend.th).join('กับ'),
  };
}

function sceneFor(situation: Situation, phase: Phase, friends: Friend[], gift?: (typeof GIFTS)[number]) {
  const who = names(friends);
  switch (situation) {
    case 'arrive':
      return phase === 'morning'
        ? { en: `The sun is up. ${who.en} comes to play.`, th: `พระอาทิตย์ขึ้นแล้ว ${who.th}มาเล่นด้วย` }
        : { en: `${who.en} comes to visit.`, th: `${who.th}มาเที่ยวบ้าน` };
    case 'gift':
      return { en: `${who.en} has ${gift?.en ?? 'a present'} for you.`, th: `${who.th}มี${gift?.th ?? 'ของขวัญ'}ให้เธอ` };
    case 'leave':
      return { en: `${who.en} ${friends.length > 1 ? 'go' : 'goes'} home.`, th: `${who.th}กลับบ้านแล้ว` };
    case 'bedtime':
      return { en: `It is night. ${who.en} is sleepy.`, th: `กลางคืนแล้ว ${who.th}ง่วงนอน` };
  }
}

type Plan = { phase: Phase; situation: Situation; friends: Friend[]; gift?: (typeof GIFTS)[number]; sticker: string };

/** The phrase that fits a (non-listening) visit. */
function answerFor(plan: Plan, leaveWord: PhraseId): PhraseId {
  switch (plan.situation) {
    case 'arrive':
      return plan.phase === 'morning' ? 'good-morning' : 'hello';
    case 'gift':
      return 'thank-you';
    case 'leave':
      return leaveWord;
    case 'bedtime':
      return 'good-night';
  }
}

/** What a friend may say first in a listening visit. */
function listenPhrases(plan: Plan): PhraseId[] {
  switch (plan.situation) {
    case 'arrive':
      return plan.phase === 'morning' ? ['good-morning', 'hello', 'hi'] : ['hello', 'hi'];
    case 'leave':
      return ['goodbye', 'bye'];
    case 'bedtime':
      return ['good-night'];
    case 'gift':
      return [];
  }
}

/**
 * A fresh day of visits: the same shape every time (morning, afternoon, night) but new
 * friends, new presents, a new goodbye word and two or three listening visits.
 * Call it in the browser only (it is random).
 */
export function makeDay(): Visit[] {
  const [morningFriend, afternoonOne, afternoonTwo, nightFriend] = shuffle(FRIENDS);
  const [morningGift, afternoonGift] = shuffle(GIFTS);
  const giver = pick([afternoonOne, afternoonTwo]);

  const plans: Plan[] = [
    { phase: 'morning', situation: 'arrive', friends: [morningFriend], sticker: morningFriend.emoji },
    { phase: 'morning', situation: 'gift', friends: [morningFriend], gift: morningGift, sticker: morningGift.emoji },
    { phase: 'morning', situation: 'leave', friends: [morningFriend], sticker: '🎒' },
    { phase: 'afternoon', situation: 'arrive', friends: [afternoonOne], sticker: afternoonOne.emoji },
    { phase: 'afternoon', situation: 'arrive', friends: [afternoonTwo], sticker: afternoonTwo.emoji },
    { phase: 'afternoon', situation: 'gift', friends: [giver], gift: afternoonGift, sticker: afternoonGift.emoji },
    { phase: 'afternoon', situation: 'leave', friends: [afternoonOne, afternoonTwo], sticker: '🏡' },
    { phase: 'night', situation: 'bedtime', friends: [nightFriend], sticker: nightFriend.emoji },
  ];

  // The very first visit is never a listening one, so the day starts gently.
  // One afternoon arrival always listens, plus one or two more somewhere else.
  const listenAt = new Set<number>([pick([3, 4])]);
  const extra = shuffle([2, 3, 4, 6, 7].filter((index) => !listenAt.has(index)));
  extra.slice(0, Math.random() < 0.5 ? 1 : 2).forEach((index) => listenAt.add(index));

  const leaveWords = shuffle<PhraseId>(['goodbye', 'bye']);

  return plans.map((plan, index) => {
    const listening = listenAt.has(index);
    const says = listening ? pick(listenPhrases(plan)) : undefined;
    const answer = says ?? answerFor(plan, plan.phase === 'morning' ? leaveWords[0] : leaveWords[1]);
    const who = names(plan.friends);
    return {
      phase: plan.phase,
      situation: plan.situation,
      friends: plan.friends.map((friend) => friend.emoji),
      scene: listening
        ? {
            en: `Listen! What ${plan.friends.length > 1 ? 'do' : 'does'} ${who.en} say?`,
            th: `ฟังสิ ${who.th}พูดว่าอะไร`,
          }
        : sceneFor(plan.situation, plan.phase, plan.friends, plan.gift),
      gift: plan.gift?.emoji,
      says,
      answer,
      options: makeOptions(answer, plan.phase, plan.situation, index === 0 ? 2 : 3),
      reply: listening ? LISTEN_REPLIES[plan.situation] : REPLIES[answer],
      sticker: plan.sticker,
    };
  });
}
