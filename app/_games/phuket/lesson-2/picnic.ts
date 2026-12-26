// English content for Beach Picnic Mix-Up (Phuket lesson 2, "me / my, you / your").
// Two people talk; a wave mixed up their things. "my" and "me" are always the one who
// talks, "your" and "you" the one who listens. A picture question wins a move, then a
// written note says what to do. Nothing has to be heard. Also read by the Lesson Content page.

/** 0 = the person on the left, 1 = the person on the right. */
export type Side = 0 | 1;
export type Pronoun = 'me' | 'my' | 'you' | 'your';
export type Thing = { en: string; th: string; emoji: string };

const thing = (en: string, th: string, emoji: string): Thing => ({ en, th, emoji });

/** Things that belong to somebody (my / your). */
export const BELONGINGS: Thing[] = [
  thing('hat', 'หมวก', '👒'),
  thing('bag', 'กระเป๋า', '👜'),
  thing('phone', 'โทรศัพท์', '📱'),
  thing('ball', 'ลูกบอล', '⚽'),
  thing('book', 'หนังสือ', '📕'),
  thing('camera', 'กล้อง', '📷'),
  thing('umbrella', 'ร่ม', '☂️'),
  thing('guitar', 'กีตาร์', '🎸'),
];

/** Food to share (me / you). */
export const FOODS: Thing[] = [
  thing('mango', 'มะม่วง', '🥭'),
  thing('coconut', 'มะพร้าว', '🥥'),
  thing('sandwich', 'แซนด์วิช', '🥪'),
  thing('banana', 'กล้วย', '🍌'),
  thing('watermelon', 'แตงโม', '🍉'),
  thing('cake', 'เค้ก', '🍰'),
  thing('water', 'น้ำ', '💧'),
  thing('pineapple', 'สับปะรด', '🍍'),
];

export type LevelKind = 'owner' | 'receiver' | 'both';
export type Level = { kind: LevelKind; title: string; titleTh: string };

export const LEVELS: Level[] = [
  { kind: 'owner', title: 'My, your', titleTh: 'ของฉัน ของคุณ' },
  { kind: 'receiver', title: 'Me, you', titleTh: 'ให้ฉัน ให้คุณ' },
  { kind: 'both', title: 'All four', titleTh: 'ครบทั้งสี่คำ' },
];

export type Text = { en: string; th: string };

export type Question = {
  speaker: Side;
  thing: Thing;
  /** The person the word stands for: the owner (my / your) or who gets it (me / you). */
  person: Side;
  answer: Pronoun;
  options: Pronoun[];
};

/** Something on the blanket. Food belongs to nobody. */
export type Item = { id: string; thing: Thing; owner: Side | null };

export type Move = {
  speaker: Side;
  itemId: string;
  /** Who gets it. In My, your the thing just goes back to its owner. */
  to: Side;
  /** Whether the learner also taps the person. */
  asksPerson: boolean;
  note: Text;
};

export type Round = { question: Question; move: Move };
export type Game = { items: Item[]; rounds: Round[] };

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const randomSide = (): Side => (Math.random() < 0.5 ? 0 : 1);
export const otherSide = (side: Side): Side => (side === 0 ? 1 : 0);
/** my / me = the one who talks. */
export const isFirstPerson = (word: Pronoun) => word === 'my' || word === 'me';
export const isOwnerWord = (word: Pronoun) => word === 'my' || word === 'your';
/** The person a word stands for when `speaker` talks. */
export const personFor = (word: Pronoun, speaker: Side): Side => (isFirstPerson(word) ? speaker : otherSide(speaker));

const thaiPronoun = (word: Pronoun) => (isFirstPerson(word) ? 'ฉัน' : 'คุณ');

export function questionParts({ answer, thing: { en } }: Pick<Question, 'answer' | 'thing'>): [string, string] {
  return isOwnerWord(answer) ? ['This is', `${en}.`] : [`The ${en} is for`, '.'];
}

export function questionText(question: Pick<Question, 'answer' | 'thing'>): Text {
  const { answer, thing: item } = question;
  return isOwnerWord(answer)
    ? { en: `This is ${answer} ${item.en}.`, th: `นี่คือ${item.th}ของ${thaiPronoun(answer)}` }
    : { en: `The ${item.en} is for ${answer}.`, th: `${item.th}นี้สำหรับ${thaiPronoun(answer)}` };
}

/** The note of a move. `owner` is my / your / the, `to` is me / you (or null: only find it). */
export function noteText(item: Thing, owner: 'my' | 'your' | 'the', to: 'me' | 'you' | null, long: boolean): Text {
  const en = `${owner} ${item.en}`;
  const th = owner === 'the' ? item.th : `${item.th}ของ${thaiPronoun(owner)}`;
  if (to === null) return { en: `Find ${en}.`, th: `หา${th}` };
  if (to === 'me') {
    return long
      ? { en: `Can you bring me ${en}?`, th: `ช่วยเอา${th}มาให้ฉันได้ไหม` }
      : { en: `Give me ${en}.`, th: `เอา${th}ให้ฉันหน่อย` };
  }
  return long
    ? { en: `I can bring you ${en}.`, th: `ฉันเอา${th}ไปให้คุณได้` }
    : { en: `I want to give you ${en}.`, th: `ฉันอยากให้${th}กับคุณ` };
}

const OPTIONS: Record<LevelKind, Pronoun[]> = {
  owner: ['my', 'your', 'me'],
  receiver: ['me', 'you', 'my'],
  both: ['me', 'my', 'you', 'your'],
};
const ANSWERS: Record<LevelKind, Pronoun[]> = {
  owner: ['my', 'my', 'your', 'your'],
  receiver: ['me', 'me', 'you', 'you'],
  both: ['me', 'my', 'you', 'your'],
};

/**
 * Four random rounds. Each move uses a different kind of thing, and both people have one of
 * each kind, so only the pronoun tells which hat is meant.
 */
export function makeGame(level: number): Game {
  const { kind } = LEVELS[level];
  const things = shuffle(kind === 'receiver' ? FOODS : BELONGINGS).slice(0, 4);
  const items: Item[] = kind === 'receiver'
    ? things.map((item) => ({ id: item.en, thing: item, owner: null }))
    : things.flatMap((item) => ([0, 1] as Side[]).map((owner) => ({ id: `${item.en}-${owner}`, thing: item, owner })));

  const answers = shuffle(ANSWERS[kind]);
  const owners = shuffle<'my' | 'your'>(['my', 'my', 'your', 'your']);
  // All four: my + me, my + you, your + me and your + you come up once each.
  const pairs = shuffle(([['my', 'me'], ['my', 'you'], ['your', 'me'], ['your', 'you']] as const).slice());
  const receivers = shuffle<'me' | 'you'>(['me', 'me', 'you', 'you']);
  const longs = shuffle([true, true, false, false]);
  const askOwned = shuffle(BELONGINGS);
  const askFood = shuffle(FOODS);

  const rounds = things.map((item, index): Round => {
    const answer = answers[index];
    const asker = randomSide();
    const speaker = randomSide();
    const [owner, to] = kind === 'both' ? pairs[index] : [owners[index], receivers[index]];
    const ownerSide = personFor(owner, speaker);
    return {
      question: {
        speaker: asker,
        thing: isOwnerWord(answer) ? askOwned[index] : askFood[index],
        person: personFor(answer, asker),
        answer,
        options: OPTIONS[kind],
      },
      move: {
        speaker,
        itemId: kind === 'receiver' ? item.en : `${item.en}-${ownerSide}`,
        to: kind === 'owner' ? ownerSide : personFor(to, speaker),
        asksPerson: kind !== 'owner',
        note: noteText(item, kind === 'receiver' ? 'the' : owner, kind === 'owner' ? null : to, longs[index]),
      },
    };
  });
  return { items: shuffle(items), rounds };
}

/** Example sentences for the Lesson Content page. */
export const ALL_SENTENCES: Text[] = [
  ...BELONGINGS.flatMap((item) => (['my', 'your'] as const).map((answer) => questionText({ answer, thing: item }))),
  ...FOODS.flatMap((item) => (['me', 'you'] as const).map((answer) => questionText({ answer, thing: item }))),
  ...(['my', 'your'] as const).flatMap((owner) =>
    (['me', 'you'] as const).flatMap((to) => [false, true].map((long) => noteText(BELONGINGS[0], owner, to, long)))),
];
