// Animal Pipes: each round the pipes are made of something different. Only the look
// changes; the pieces, the board and the water work the same.

type PipeColors = { rim: string; fill: string };

export type PipeLook = {
  id: string;
  /** A pipe nothing flows through yet. */
  normal: PipeColors;
  /** A pipe joined to an animal, and the start and end pieces. */
  connected: PipeColors;
  /** A pipe fixed to the board (it also gets bolts). */
  locked: PipeColors;
  /** Rings across each arm: bamboo joints, toy stripes, barrel hoops. */
  bands?: string;
  /** A thin shiny line along the middle. */
  shine?: string;
};

export const PIPE_LOOKS: PipeLook[] = [
  {
    id: 'metal',
    normal: { rim: '#4a5055', fill: '#b4bbc0' },
    connected: { rim: '#3f4448', fill: '#8f989e' },
    locked: { rim: '#262b30', fill: '#5b6873' },
  },
  {
    id: 'copper',
    normal: { rim: '#6b3415', fill: '#d8894a' },
    connected: { rim: '#5a2b10', fill: '#b8692e' },
    locked: { rim: '#3d1c08', fill: '#8a4a22' },
    shine: '#f6c49b',
  },
  {
    id: 'bamboo',
    normal: { rim: '#4d7a1f', fill: '#a8d65a' },
    connected: { rim: '#3c6216', fill: '#86b83e' },
    locked: { rim: '#2c4710', fill: '#5f8a2a' },
    bands: '#3c6216',
  },
  {
    id: 'toy',
    normal: { rim: '#1864ab', fill: '#74c0fc' },
    connected: { rim: '#124d85', fill: '#4dabf7' },
    locked: { rim: '#0b3d6e', fill: '#1c7ed6' },
    bands: '#ffd43b',
  },
  {
    id: 'gold',
    normal: { rim: '#8a6100', fill: '#f2c94c' },
    connected: { rim: '#6e4d00', fill: '#d9a82b' },
    locked: { rim: '#4a3300', fill: '#a67c00' },
    shine: '#fff3bf',
  },
  {
    id: 'glass',
    normal: { rim: '#5c9fb3', fill: 'rgba(230, 250, 255, 0.65)' },
    connected: { rim: '#3f8299', fill: 'rgba(200, 240, 250, 0.75)' },
    locked: { rim: '#2c5f70', fill: 'rgba(150, 200, 215, 0.8)' },
    shine: 'rgba(255, 255, 255, 0.95)',
  },
  {
    id: 'wood',
    normal: { rim: '#5c3a1e', fill: '#b07a45' },
    connected: { rim: '#4a2e17', fill: '#8f5f33' },
    locked: { rim: '#2e1c0d', fill: '#6b4423' },
    bands: '#343a40',
  },
];

/** Index of a random look, never the same as the one before. */
export function pickPipeLook(previous?: number): number {
  const count = PIPE_LOOKS.length;
  if (previous === undefined) return Math.floor(Math.random() * count);
  return (previous + 1 + Math.floor(Math.random() * (count - 1))) % count;
}
