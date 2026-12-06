// Every maze lesson uses the same maze. Its look is one of these themes, picked at random
// when the lesson opens; the 🎲 button swaps it at any time (the maze and the player stay put).
// The pictures themselves are drawn in code: see _components/mazeThemeArt.ts.

export type MazeThemeId = 'beach' | 'jungle' | 'temple' | 'night-market';

export type MazeThemeInfo = {
  id: MazeThemeId;
  name: string;
  emoji: string;
  /** Buttons, quiz options and the quiz border. */
  color: string;
  colorDark: string;
  /** Page background around the game. */
  pageGradient: string;
};

export const MAZE_THEMES: MazeThemeInfo[] = [
  {
    id: 'beach',
    name: 'Beach',
    emoji: '🏖️',
    color: '#EF6C00',
    colorDark: '#D84315',
    // Sky at the top, sea in the middle, sand at the bottom.
    pageGradient:
      'linear-gradient(180deg, #8fd8f2 0%, #c9eef7 30%, #4fb6d8 31%, #1e8fb8 62%, #f2d9a2 63%, #e8c582 100%)',
  },
  {
    id: 'jungle',
    name: 'Jungle',
    emoji: '🌴',
    color: '#2E7D32',
    colorDark: '#1B5E20',
    pageGradient: 'linear-gradient(180deg, #a5d6a7 0%, #43a047 35%, #1b5e20 70%, #5d4037 100%)',
  },
  {
    id: 'temple',
    name: 'Temple',
    emoji: '🛕',
    color: '#B23121',
    colorDark: '#8E1B1B',
    pageGradient: 'linear-gradient(180deg, #ffe082 0%, #f2b84b 30%, #a52a1c 65%, #5d0f0f 100%)',
  },
  {
    id: 'night-market',
    name: 'Night market',
    emoji: '🏮',
    color: '#7B1FA2',
    colorDark: '#4A148C',
    pageGradient: 'linear-gradient(180deg, #0d1028 0%, #1f2550 50%, #4a2a6b 85%, #7b3f6e 100%)',
  },
];

/** Same size for every maze lesson: 17 columns × 21 rows. */
export const MAZE_COLUMNS = 17;

export function getMazeTheme(id: MazeThemeId): MazeThemeInfo {
  return MAZE_THEMES.find((theme) => theme.id === id) ?? MAZE_THEMES[0];
}

/** A random theme, never the one passed in (so the 🎲 button always changes something). */
export function randomMazeTheme(current?: MazeThemeId): MazeThemeId {
  const choices = MAZE_THEMES.filter((theme) => theme.id !== current);
  return choices[Math.floor(Math.random() * choices.length)].id;
}
