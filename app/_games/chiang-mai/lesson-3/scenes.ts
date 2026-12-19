import type { Trip } from './clothes';

/**
 * Where the buddy gets dressed. Dress-up rounds pick one at random (never the same
 * twice in a row); suitcase rounds use the weather of their trip.
 */

/** How a background picture moves. */
export type DecorMotion = 'drift' | 'bob' | 'sway' | 'twinkle' | 'fall' | 'rise';

export type SceneId = 'bedroom' | 'park' | 'party' | 'lanterns' | 'beach' | 'snow' | 'rain';

export type Scene = {
  id: SceneId;
  icon: string;
  title: string;
  titleTh: string;
  decor: { emoji: string; motion: DecorMotion; count?: number }[];
};

export const SCENES: Record<SceneId, Scene> = {
  bedroom: {
    id: 'bedroom',
    icon: '🛏️',
    title: 'Bedroom',
    titleTh: 'ห้องนอน',
    decor: [
      { emoji: '🧸', motion: 'bob' },
      { emoji: '🪴', motion: 'sway' },
      { emoji: '🖼️', motion: 'sway' },
      { emoji: '⏰', motion: 'bob' },
      { emoji: '🐈', motion: 'bob' },
    ],
  },
  park: {
    id: 'park',
    icon: '🌳',
    title: 'In the Park',
    titleTh: 'ในสวนสาธารณะ',
    decor: [
      { emoji: '☁️', motion: 'drift', count: 2 },
      { emoji: '🦋', motion: 'drift' },
      { emoji: '🌳', motion: 'sway' },
      { emoji: '🌷', motion: 'sway' },
      { emoji: '🐿️', motion: 'bob' },
      { emoji: '🪁', motion: 'bob' },
    ],
  },
  party: {
    id: 'party',
    icon: '🎉',
    title: 'Party Time',
    titleTh: 'งานปาร์ตี้',
    decor: [
      { emoji: '🎈', motion: 'rise', count: 3 },
      { emoji: '🎊', motion: 'fall', count: 3 },
      { emoji: '🎂', motion: 'bob' },
      { emoji: '🎁', motion: 'bob' },
      { emoji: '✨', motion: 'twinkle', count: 2 },
    ],
  },
  lanterns: {
    id: 'lanterns',
    icon: '🏮',
    title: 'Lantern Night',
    titleTh: 'คืนยี่เป็ง',
    decor: [
      { emoji: '🏮', motion: 'rise', count: 5 },
      { emoji: '✨', motion: 'twinkle', count: 3 },
      { emoji: '🌕', motion: 'bob' },
    ],
  },
  beach: {
    id: 'beach',
    icon: '🏖️',
    title: 'At the Beach',
    titleTh: 'ที่ชายหาด',
    decor: [
      { emoji: '☁️', motion: 'drift' },
      { emoji: '🐦', motion: 'drift' },
      { emoji: '🌴', motion: 'sway' },
      { emoji: '🐚', motion: 'bob' },
      { emoji: '🦀', motion: 'bob' },
      { emoji: '⛵', motion: 'drift' },
    ],
  },
  snow: {
    id: 'snow',
    icon: '❄️',
    title: 'Cold Mountain',
    titleTh: 'ภูเขาหนาว',
    decor: [
      { emoji: '❄️', motion: 'fall', count: 8 },
      { emoji: '⛄', motion: 'bob' },
      { emoji: '🌲', motion: 'sway', count: 2 },
    ],
  },
  rain: {
    id: 'rain',
    icon: '🌧️',
    title: 'Rainy Day',
    titleTh: 'วันฝนตก',
    decor: [
      { emoji: '💧', motion: 'fall', count: 10 },
      { emoji: '🌧️', motion: 'drift', count: 2 },
      { emoji: '🐸', motion: 'bob' },
      { emoji: '🐌', motion: 'bob' },
    ],
  },
};

/** The places a dress-up round can happen at. */
export const DRESS_SCENES: SceneId[] = ['bedroom', 'park', 'party', 'lanterns', 'beach', 'snow'];

export function tripScene(trip: Trip): SceneId {
  return trip.id === 'cold' ? 'snow' : trip.id;
}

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

export function scatterDecor(scene: Scene): DecorItem[] {
  return scene.decor.flatMap(({ emoji, motion, count = 1 }) =>
    Array.from({ length: count }, () => {
      const travels = motion === 'drift' || motion === 'fall' || motion === 'rise';
      return {
        emoji,
        motion,
        left: Math.random() * 94,
        top: motion === 'drift' ? 4 + Math.random() * 28 : 8 + Math.random() * 80,
        size: (motion === 'fall' ? 16 : 26) + Math.random() * 18,
        delay: travels ? -Math.random() * 20 : -Math.random() * 3,
        duration:
          motion === 'drift' ? 28 + Math.random() * 24
            : motion === 'fall' ? 6 + Math.random() * 6
              : motion === 'rise' ? 12 + Math.random() * 10
                : 3 + Math.random() * 3,
      };
    }),
  );
}
