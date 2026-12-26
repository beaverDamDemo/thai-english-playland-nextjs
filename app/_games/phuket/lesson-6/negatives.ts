// English content for Silly Parrot (Phuket lesson 6, "Negative Sentences").
// The parrot says something wrong, the picture shows the truth, and the learner makes the
// sentence negative. Also read by the Lesson Content page.

type Pronoun = 'I' | 'he' | 'she' | 'it' | 'we' | 'they';

type Common = {
  subject: string;
  /** Which pronoun the subject stands for ("The elephant" → it), used in explanations. */
  who: Pronoun;
  rest: string;
  /** What is really true, shown and read after the right answer. */
  truth: string;
  truthTh: string;
  /** The negative sentence in Thai. */
  th: string;
  emoji: string;
};
export type BeItem = Common & { kind: 'be'; be: 'am' | 'is' | 'are' };
export type DoItem = Common & { kind: 'do'; verb: string; verbS: string };
export type Item = BeItem | DoItem;

const be = (
  subject: string, who: Pronoun, form: BeItem['be'], rest: string,
  truth: string, emoji: string, th: string, truthTh: string,
): BeItem => ({ kind: 'be', subject, who, be: form, rest, truth, emoji, th, truthTh });

const act = (
  subject: string, who: Pronoun, verb: string, verbS: string, rest: string,
  truth: string, emoji: string, th: string, truthTh: string,
): DoItem => ({ kind: 'do', subject, who, verb, verbS, rest, truth, emoji, th, truthTh });

export const BE_ITEMS: BeItem[] = [
  be('I', 'I', 'am', 'a cat', 'I am a parrot!', '🦜', 'ฉันไม่ใช่แมว', 'ฉันเป็นนกแก้ว'),
  be('I', 'I', 'am', 'a fish', 'I am a bird!', '🦜', 'ฉันไม่ใช่ปลา', 'ฉันเป็นนก'),
  be('The elephant', 'it', 'is', 'small', 'It is big!', '🐘', 'ช้างตัวไม่เล็ก', 'มันตัวใหญ่'),
  be('The ice', 'it', 'is', 'hot', 'It is cold!', '🧊', 'น้ำแข็งไม่ร้อน', 'มันเย็น'),
  be('The fire', 'it', 'is', 'cold', 'It is hot!', '🔥', 'ไฟไม่เย็น', 'มันร้อน'),
  be('The snail', 'it', 'is', 'fast', 'It is slow!', '🐌', 'หอยทากไม่เร็ว', 'มันช้า'),
  be('The fish', 'it', 'is', 'in a tree', 'It is in the water!', '🐟🌊', 'ปลาไม่ได้อยู่บนต้นไม้', 'มันอยู่ในน้ำ'),
  be('The baby', 'it', 'is', 'old', 'The baby is young!', '👶', 'เด็กทารกไม่แก่', 'เด็กทารกอายุน้อย'),
  be('The bananas', 'they', 'are', 'blue', 'They are yellow!', '🍌', 'กล้วยไม่ใช่สีน้ำเงิน', 'มันสีเหลือง'),
  be('The chilies', 'they', 'are', 'sweet', 'They are spicy!', '🌶️', 'พริกไม่หวาน', 'มันเผ็ด'),
  be('The trees', 'they', 'are', 'pink', 'They are green!', '🌳', 'ต้นไม้ไม่ใช่สีชมพู', 'มันสีเขียว'),
  be('The lemons', 'they', 'are', 'sweet', 'They are sour!', '🍋', 'มะนาวไม่หวาน', 'มันเปรี้ยว'),
];

export const DO_ITEMS: DoItem[] = [
  act('I', 'I', 'have', 'has', 'four legs', 'I have two legs!', '🦜', 'ฉันไม่ได้มีสี่ขา', 'ฉันมีสองขา'),
  act('We', 'we', 'eat', 'eats', 'shoes', 'We eat fruit!', '🦜🍎', 'พวกเราไม่กินรองเท้า', 'พวกเรากินผลไม้'),
  act('Fish', 'they', 'live', 'lives', 'in trees', 'They live in water!', '🐟🌊', 'ปลาไม่ได้อาศัยอยู่บนต้นไม้', 'พวกมันอาศัยอยู่ในน้ำ'),
  act('Cows', 'they', 'eat', 'eats', 'fish', 'They eat grass!', '🐄🌿', 'วัวไม่กินปลา', 'พวกมันกินหญ้า'),
  act('Penguins', 'they', 'fly', 'flies', '', 'They swim!', '🐧🌊', 'เพนกวินไม่บิน', 'พวกมันว่ายน้ำ'),
  act('Monkeys', 'they', 'live', 'lives', 'in the sea', 'They live in trees!', '🐒🌳', 'ลิงไม่ได้อาศัยอยู่ในทะเล', 'พวกมันอาศัยอยู่บนต้นไม้'),
  act('A snake', 'it', 'have', 'has', 'legs', 'It has a long body!', '🐍', 'งูไม่มีขา', 'มันมีลำตัวยาว'),
  act('A cat', 'it', 'say', 'says', '“woof”', 'It says “meow”!', '🐈', 'แมวไม่ร้อง “โฮ่ง”', 'มันร้อง “เหมียว”'),
  act('Milk', 'it', 'come', 'comes', 'from fish', 'It comes from cows!', '🥛🐄', 'นมไม่ได้มาจากปลา', 'มันมาจากวัว'),
  act('An elephant', 'it', 'eat', 'eats', 'meat', 'It eats plants!', '🐘🌿', 'ช้างไม่กินเนื้อ', 'มันกินพืช'),
  act('He', 'he', 'drive', 'drives', 'a bus', 'He drives a taxi!', '👨🚕', 'เขาไม่ได้ขับรถบัส', 'เขาขับแท็กซี่'),
  act('She', 'she', 'drink', 'drinks', 'coffee', 'She drinks tea!', '👩🍵', 'เธอไม่ดื่มกาแฟ', 'เธอดื่มชา'),
  act('He', 'he', 'play', 'plays', 'football', 'He plays the guitar!', '👨🎸', 'เขาไม่เล่นฟุตบอล', 'เขาเล่นกีตาร์'),
];

export type LevelKind = 'place' | 'helper' | 'fix';
export type Level = { kind: LevelKind; title: string; titleTh: string };

export const LEVELS: Level[] = [
  { kind: 'place', title: 'Put NOT', titleTh: 'วางคำว่า not' },
  { kind: 'helper', title: 'Don’t · Doesn’t', titleTh: 'ไม่ทำ' },
  { kind: 'fix', title: 'Fix It', titleTh: 'แก้ประโยค' },
];

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/** don't / doesn't / isn't / aren't ("I am" has no short form here: I am not). */
export function negativeOf(item: Item): string {
  if (item.kind === 'do') return ['he', 'she', 'it'].includes(item.who) ? 'doesn’t' : 'don’t';
  return item.be === 'am' ? 'am not' : item.be === 'is' ? 'isn’t' : 'aren’t';
}

/** Six random rounds in which every answer of the level comes up. */
export function makeRounds(level: number): Item[] {
  const { kind } = LEVELS[level];
  const take = (items: Item[], answer: string, count: number) =>
    shuffle(items.filter((item) => negativeOf(item) === answer)).slice(0, count);
  if (kind === 'place') {
    return shuffle([...take(BE_ITEMS, 'am not', 1), ...take(BE_ITEMS, 'isn’t', 3), ...take(BE_ITEMS, 'aren’t', 2)]);
  }
  if (kind === 'helper') return shuffle([...take(DO_ITEMS, 'don’t', 3), ...take(DO_ITEMS, 'doesn’t', 3)]);
  return shuffle([
    ...take(BE_ITEMS, 'isn’t', 1), ...take(BE_ITEMS, 'aren’t', 1),
    ...take(DO_ITEMS, 'don’t', 2), ...take(DO_ITEMS, 'doesn’t', 2),
  ]);
}

const sentence = (...words: string[]) => `${words.filter(Boolean).join(' ')}.`;

/** What the parrot says at first (wrong): "A cat says “woof”." */
export function claim(item: Item): string {
  const verb = item.kind === 'be' ? item.be : negativeOf(item) === 'doesn’t' ? item.verbS : item.verb;
  return sentence(item.subject, verb, item.rest);
}

/** The corrected sentence. `long` writes "is not" in full, as in Put NOT. */
export function negativeSentence(item: Item, long = false): string {
  if (item.kind === 'do') return sentence(item.subject, negativeOf(item), item.verb, item.rest);
  return sentence(item.subject, long ? `${item.be} not` : negativeOf(item), item.rest);
}

export type Step = { options: string[]; answer: string };

/** The choices of a round, one after the other. Put NOT uses the gap numbers 0, 1, 2. */
export function stepsFor(level: number, item: Item): Step[] {
  const { kind } = LEVELS[level];
  if (kind === 'place') return [{ options: ['0', '1', '2'], answer: '1' }];
  const answer = negativeOf(item);
  if (kind === 'helper' || item.kind === 'be') {
    const options = item.kind === 'be' ? ['isn’t', 'aren’t', 'don’t'] : ['don’t', 'doesn’t', 'isn’t'];
    return [{ options: shuffle(options), answer }];
  }
  return [
    { options: shuffle(['don’t', 'doesn’t', 'isn’t']), answer },
    { options: shuffle([item.verb, item.verbS]), answer: item.verb },
  ];
}
