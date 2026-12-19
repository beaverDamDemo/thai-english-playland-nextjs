export type FoodGroup = 'fruit' | 'veg' | 'drink' | 'other';

export type Food = {
  id: string;
  name: string;
  plural: string;
  /** 'some' marks a food we never count ("some milk"), so it is never asked for twice. */
  article: 'a' | 'an' | 'some';
  thai: string;
  emoji: string;
  group: FoodGroup;
};

export const FOODS: Record<string, Food> = {
  apple: { id: 'apple', name: 'apple', plural: 'apples', article: 'an', thai: 'แอปเปิล', emoji: '🍎', group: 'fruit' },
  banana: { id: 'banana', name: 'banana', plural: 'bananas', article: 'a', thai: 'กล้วย', emoji: '🍌', group: 'fruit' },
  orange: { id: 'orange', name: 'orange', plural: 'oranges', article: 'an', thai: 'ส้ม', emoji: '🍊', group: 'fruit' },
  grapes: { id: 'grapes', name: 'grapes', plural: 'grapes', article: 'some', thai: 'องุ่น', emoji: '🍇', group: 'fruit' },
  strawberry: { id: 'strawberry', name: 'strawberry', plural: 'strawberries', article: 'a', thai: 'สตรอว์เบอร์รี', emoji: '🍓', group: 'fruit' },
  watermelon: { id: 'watermelon', name: 'watermelon', plural: 'watermelons', article: 'a', thai: 'แตงโม', emoji: '🍉', group: 'fruit' },
  carrot: { id: 'carrot', name: 'carrot', plural: 'carrots', article: 'a', thai: 'แครอท', emoji: '🥕', group: 'veg' },
  tomato: { id: 'tomato', name: 'tomato', plural: 'tomatoes', article: 'a', thai: 'มะเขือเทศ', emoji: '🍅', group: 'veg' },
  corn: { id: 'corn', name: 'corn', plural: 'corn', article: 'some', thai: 'ข้าวโพด', emoji: '🌽', group: 'veg' },
  potato: { id: 'potato', name: 'potato', plural: 'potatoes', article: 'a', thai: 'มันฝรั่ง', emoji: '🥔', group: 'veg' },
  broccoli: { id: 'broccoli', name: 'broccoli', plural: 'broccoli', article: 'some', thai: 'บรอกโคลี', emoji: '🥦', group: 'veg' },
  milk: { id: 'milk', name: 'milk', plural: 'milk', article: 'some', thai: 'นม', emoji: '🥛', group: 'drink' },
  water: { id: 'water', name: 'water', plural: 'water', article: 'some', thai: 'น้ำ', emoji: '💧', group: 'drink' },
  juice: { id: 'juice', name: 'juice', plural: 'juice', article: 'some', thai: 'น้ำผลไม้', emoji: '🧃', group: 'drink' },
  tea: { id: 'tea', name: 'tea', plural: 'tea', article: 'some', thai: 'ชา', emoji: '🍵', group: 'drink' },
  bread: { id: 'bread', name: 'bread', plural: 'bread', article: 'some', thai: 'ขนมปัง', emoji: '🍞', group: 'other' },
  egg: { id: 'egg', name: 'egg', plural: 'eggs', article: 'an', thai: 'ไข่', emoji: '🥚', group: 'other' },
  rice: { id: 'rice', name: 'rice', plural: 'rice', article: 'some', thai: 'ข้าว', emoji: '🍚', group: 'other' },
};

export type OrderLine = { food: string; qty: number };
export type MarketRound = { order: OrderLine[]; shelf: string[] };
export type MarketLevel = { title: string; titleTh: string };

export const MARKET_LEVELS: MarketLevel[] = [
  { title: 'Fruit', titleTh: 'ผลไม้' },
  { title: 'Veg & Drinks', titleTh: 'ผักและเครื่องดื่ม' },
  { title: 'Big Order', titleTh: 'ออเดอร์ใหญ่' },
];

export const ROUNDS_PER_LEVEL = 3;
const SHELF_SIZE = 6;
/** The most food one basket holds (the basket shows one slot per item). */
const MAX_ITEMS = 6;

const ALL_FOODS = Object.keys(FOODS);
const inGroup = (...groups: FoodGroup[]) =>
  ALL_FOODS.filter((id) => groups.includes(FOODS[id].group));
const isCountable = (id: string) => FOODS[id].article !== 'some';

function shuffle<T>(items: readonly T[]): T[] {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const swap = Math.floor(Math.random() * (index + 1));
    [result[index], result[swap]] = [result[swap], result[index]];
  }
  return result;
}

function randomInt(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

/** The order plus other foods from `pool` until the shelf is full, in random order. */
function withShelf(order: OrderLine[], pool: string[]): MarketRound {
  const wanted = order.map((line) => line.food);
  const others = shuffle(pool.filter((id) => !wanted.includes(id)));
  const shelf = shuffle([...wanted, ...others.slice(0, SHELF_SIZE - wanted.length)]);
  return { order, shelf };
}

/** Level 1: one, two, then three different fruits. */
function fruitRound(roundIndex: number): MarketRound {
  const pool = inGroup('fruit');
  const order = shuffle(pool)
    .slice(0, roundIndex + 1)
    .map((food) => ({ food, qty: 1 }));
  return withShelf(order, pool);
}

/** Level 2: two, then three foods, always at least one vegetable and one drink. */
function vegDrinkRound(roundIndex: number): MarketRound {
  const veg = shuffle(inGroup('veg'));
  const drinks = shuffle(inGroup('drink'));
  const size = roundIndex === 0 ? 2 : 3;
  const extra = shuffle([...veg.slice(1), ...drinks.slice(1)]).slice(0, size - 2);
  const order = shuffle([veg[0], drinks[0], ...extra]).map((food) => ({ food, qty: 1 }));
  return withShelf(order, [...veg, ...drinks]);
}

/**
 * Level 3: counting. Rounds 1-2 have two foods, round 3 has three; the first food is
 * always one we can count, two or three of it. Never more than fits in the basket.
 */
function bigRound(roundIndex: number): MarketRound {
  const counted = shuffle(ALL_FOODS.filter(isCountable));
  const first = counted[0];
  const rest = shuffle(ALL_FOODS.filter((id) => id !== first)).slice(0, roundIndex === 2 ? 2 : 1);
  const order: OrderLine[] = [{ food: first, qty: randomInt(2, 3) }];
  for (const food of rest) {
    const used = order.reduce((sum, line) => sum + line.qty, 0);
    const room = MAX_ITEMS - used - (rest.length - order.length);
    const qty = isCountable(food) ? randomInt(1, Math.max(1, Math.min(3, room))) : 1;
    order.push({ food, qty });
  }
  return withShelf(shuffle(order), ALL_FOODS);
}

/** Random orders for one level. Made in the browser, so every visit is different. */
export function makeRounds(levelIndex: number): MarketRound[] {
  const make = levelIndex === 0 ? fruitRound : levelIndex === 1 ? vegDrinkRound : bigRound;
  return Array.from({ length: ROUNDS_PER_LEVEL }, (_, roundIndex) => make(roundIndex));
}

const NUMBER_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five'];

export function lineEnglish({ food, qty }: OrderLine): string {
  const item = FOODS[food];
  return qty === 1
    ? `${item.article} ${item.name}`
    : `${NUMBER_WORDS[qty]} ${item.plural}`;
}

export function orderEnglish(order: OrderLine[]): string {
  const parts = order.map(lineEnglish);
  const joined =
    parts.length < 2
      ? parts.join('')
      : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `I want ${joined}, please.`;
}

export function orderThai(order: OrderLine[]): string {
  const parts = order.map(({ food, qty }) =>
    qty === 1 ? FOODS[food].thai : `${FOODS[food].thai} ${qty}`,
  );
  // Like the English: และ ("and") only before the last food.
  const joined =
    parts.length < 2
      ? parts.join('')
      : `${parts.slice(0, -1).join(' ')} และ${parts[parts.length - 1]}`;
  return `ฉันขอ${joined}`;
}
