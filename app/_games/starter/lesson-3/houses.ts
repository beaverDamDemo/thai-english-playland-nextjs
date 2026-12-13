// Knock Knock: each new day happens at a slightly different house. Only the look
// changes: the door, the friends and the questions stay where they are.

/** Decorations: names are classes in KnockKnock.module.css. */
export type HouseExtra = 'chimney' | 'thaiRoof' | 'fence';

export type HouseStyle = {
  id: string;
  /** CSS backgrounds for the roof, the wall and the door. */
  roof: string;
  wall: string;
  door: string;
  /** Window frame color and shape. */
  frame: string;
  windowShape: 'square' | 'round' | 'arch';
  extras: HouseExtra[];
  /** Emoji in the garden: [left side, right side]. */
  garden: [string, string];
};

export const HOUSES: HouseStyle[] = [
  {
    id: 'cottage',
    roof: 'linear-gradient(180deg, #e2553f 0%, #b83a2b 100%)',
    wall: 'linear-gradient(180deg, #fff1d6 0%, #f6dcaf 100%)',
    door: 'linear-gradient(180deg, #a8632e 0%, #8a4b20 100%)',
    frame: '#9a6a3a',
    windowShape: 'square',
    extras: ['chimney'],
    garden: ['🌳', '🌷'],
  },
  {
    id: 'thai',
    roof: 'linear-gradient(180deg, #a4161a 0%, #660708 100%)',
    wall: 'repeating-linear-gradient(180deg, #b07842 0 11%, #96602e 11% 12.5%)',
    door: 'linear-gradient(180deg, #c1121f 0%, #8d0801 100%)',
    frame: '#d4a017',
    windowShape: 'arch',
    extras: ['thaiRoof'],
    garden: ['🌺', '🪴'],
  },
  {
    id: 'beach',
    roof: 'repeating-linear-gradient(100deg, #e0b04a 0 5%, #c18f2c 5% 7%)',
    wall: 'linear-gradient(180deg, #a7f3eb 0%, #63d3c9 100%)',
    door: 'linear-gradient(180deg, #ffffff 0%, #dfe7ea 100%)',
    frame: '#ffffff',
    windowShape: 'round',
    extras: [],
    garden: ['🌴', '🐚'],
  },
  {
    id: 'candy',
    roof: 'linear-gradient(180deg, #8b5a3c 0%, #5c3a24 100%)',
    wall: 'linear-gradient(180deg, #ffd6e8 0%, #ffadd2 100%)',
    door: 'linear-gradient(180deg, #8ce99a 0%, #51cf66 100%)',
    frame: '#ffffff',
    windowShape: 'round',
    extras: [],
    garden: ['🍭', '🧁'],
  },
  {
    id: 'farm',
    roof: 'linear-gradient(180deg, #4caf50 0%, #2e7d32 100%)',
    wall: 'linear-gradient(180deg, #fff3a3 0%, #ffe066 100%)',
    door: 'linear-gradient(180deg, #4dabf7 0%, #1c7ed6 100%)',
    frame: '#2e7d32',
    windowShape: 'square',
    extras: ['fence'],
    garden: ['🌻', '🐓'],
  },
  {
    id: 'brick',
    roof: 'linear-gradient(180deg, #5c6b80 0%, #3d4858 100%)',
    wall:
      'repeating-linear-gradient(180deg, transparent 0 9%, rgba(90, 30, 10, 0.35) 9% 10%), ' +
      'repeating-linear-gradient(90deg, transparent 0 14%, rgba(90, 30, 10, 0.22) 14% 15%), #c8553d',
    door: 'linear-gradient(180deg, #2f9e44 0%, #2b8a3e 100%)',
    frame: '#f8f9fa',
    windowShape: 'arch',
    extras: ['chimney'],
    garden: ['🌲', '📮'],
  },
];

const LAST_HOUSE_KEY = 'playland-knock-last-house';

/** A random house, never the one before (also not the one from the last visit). */
export function pickHouse(previousId?: string): HouseStyle {
  let last = previousId;
  if (!last) {
    try {
      last = window.localStorage.getItem(LAST_HOUSE_KEY) ?? undefined;
    } catch {
      // Storage blocked: any house is fine.
    }
  }
  const choices = HOUSES.filter((house) => house.id !== last);
  const house = choices[Math.floor(Math.random() * choices.length)];
  try {
    window.localStorage.setItem(LAST_HOUSE_KEY, house.id);
  } catch {
    // Not remembered; the next visit may repeat it, which is harmless.
  }
  return house;
}
