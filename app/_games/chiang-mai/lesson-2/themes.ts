/**
 * The markets an order can happen at. Every order picks one at random (never the same
 * twice in a row), so the scene, the stall and the shelf keep changing while playing.
 */

/** How a background picture moves: across the sky, up and down, side to side, or blinking. */
export type DecorMotion = 'drift' | 'bob' | 'sway' | 'twinkle';

export type MarketTheme = {
  id: 'morning' | 'floating' | 'night' | 'hill' | 'cart';
  icon: string;
  title: string;
  titleTh: string;
  /** Pictures scattered over the background. */
  decor: { emoji: string; motion: DecorMotion }[];
  /** A swinging row of little things hung along the top of the stall, if any. */
  garland: string | null;
};

export const MARKET_THEMES: MarketTheme[] = [
  {
    id: 'morning',
    icon: '☀️',
    title: 'Morning Market',
    titleTh: 'ตลาดเช้า',
    decor: [
      { emoji: '☁️', motion: 'drift' },
      { emoji: '☁️', motion: 'drift' },
      { emoji: '🐦', motion: 'drift' },
      { emoji: '🌼', motion: 'sway' },
      { emoji: '🌿', motion: 'sway' },
      { emoji: '🐓', motion: 'bob' },
    ],
    garland: null,
  },
  {
    id: 'floating',
    icon: '🛶',
    title: 'Floating Market',
    titleTh: 'ตลาดน้ำ',
    decor: [
      { emoji: '🛶', motion: 'drift' },
      { emoji: '🦆', motion: 'drift' },
      { emoji: '🪷', motion: 'bob' },
      { emoji: '🐟', motion: 'bob' },
      { emoji: '☁️', motion: 'drift' },
      { emoji: '🌴', motion: 'sway' },
    ],
    garland: '🪷',
  },
  {
    id: 'night',
    icon: '🏮',
    title: 'Night Market',
    titleTh: 'ตลาดกลางคืน',
    decor: [
      { emoji: '✨', motion: 'twinkle' },
      { emoji: '⭐', motion: 'twinkle' },
      { emoji: '✨', motion: 'twinkle' },
      { emoji: '🌙', motion: 'bob' },
      { emoji: '🦉', motion: 'sway' },
      { emoji: '🎆', motion: 'twinkle' },
    ],
    garland: '🏮',
  },
  {
    id: 'hill',
    icon: '⛰️',
    title: 'Hill Market',
    titleTh: 'ตลาดดอย',
    decor: [
      { emoji: '🐘', motion: 'bob' },
      { emoji: '🦋', motion: 'drift' },
      { emoji: '☁️', motion: 'drift' },
      { emoji: '🌲', motion: 'sway' },
      { emoji: '🌸', motion: 'sway' },
      { emoji: '🍃', motion: 'drift' },
    ],
    garland: '🚩',
  },
  {
    id: 'cart',
    icon: '🛒',
    title: 'Street Cart',
    titleTh: 'รถเข็นขายของ',
    decor: [
      { emoji: '🛵', motion: 'drift' },
      { emoji: '🚲', motion: 'drift' },
      { emoji: '🌳', motion: 'sway' },
      { emoji: '🐈', motion: 'bob' },
      { emoji: '🐕', motion: 'bob' },
      { emoji: '☁️', motion: 'drift' },
    ],
    garland: null,
  },
];

/** One background picture, placed at random. */
export type DecorItem = {
  emoji: string;
  motion: DecorMotion;
  left: number;
  top: number;
  size: number;
  /** Seconds; negative, so moving pictures start part-way through. */
  delay: number;
  duration: number;
};

export function scatterDecor(theme: MarketTheme): DecorItem[] {
  return theme.decor.map(({ emoji, motion }) => ({
    emoji,
    motion,
    left: Math.random() * 92,
    // Things that fly stay in the sky; the rest anywhere.
    top: motion === 'drift' ? 4 + Math.random() * 30 : 8 + Math.random() * 80,
    size: 26 + Math.random() * 22,
    delay: -Math.random() * 30,
    duration: motion === 'drift' ? 28 + Math.random() * 24 : 3 + Math.random() * 3,
  }));
}
