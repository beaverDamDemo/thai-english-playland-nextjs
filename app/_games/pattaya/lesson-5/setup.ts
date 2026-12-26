// What changes from game to game: the verbs asked, the scene and the tank's paint.
import type { CSSProperties } from 'react';
import type { VerbEntry } from './Quiz';
import { VERBS } from './verbs';

export const VERBS_PER_GAME = 10;

const LAST_VERBS_KEY = 'playland-tank-last-verbs';
const LAST_SCENE_KEY = 'playland-tank-last-scene';

export const SCENES = ['beach', 'sunset', 'night', 'rain'] as const;
export type Scene = (typeof SCENES)[number];

// Colours used by TANK_SVG (scenery.tsx) through CSS variables.
type Paint = Record<`--tank-${string}`, string>;
const OLIVE: Paint = { '--tank-shine': '#dfe8b8', '--tank-light': '#a9b56f', '--tank-mid': '#7b8a48', '--tank-dark': '#556132', '--tank-line': '#363f1f', '--tank-camo-a': '#3f4a25', '--tank-camo-b': '#6b4d2c' };
const PAINTS: Paint[] = [
  // sand
  { '--tank-shine': '#f7ebc9', '--tank-light': '#e9d29b', '--tank-mid': '#c4a468', '--tank-dark': '#96794a', '--tank-line': '#6e5a35', '--tank-camo-a': '#6f7a45', '--tank-camo-b': '#7d5a36' },
  OLIVE,
  // grey
  { '--tank-shine': '#eef3f7', '--tank-light': '#b9c4cc', '--tank-mid': '#8896a1', '--tank-dark': '#5d6a75', '--tank-line': '#39434c', '--tank-camo-a': '#4c5a66', '--tank-camo-b': '#dfe5ea' },
  // rust red
  { '--tank-shine': '#ffdcc2', '--tank-light': '#d98d68', '--tank-mid': '#b0603f', '--tank-dark': '#7d3f29', '--tank-line': '#51281a', '--tank-camo-a': '#5a3b2c', '--tank-camo-b': '#e0b183' },
];

export type GameSetup = { verbs: VerbEntry[]; scene: Scene; paint: CSSProperties };

export function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function readStored(key: string): string {
  try {
    return window.localStorage.getItem(key) ?? '';
  } catch {
    return '';
  }
}

function store(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage blocked (private mode): the next game is simply fully random.
  }
}

/** Call in the browser only (random, and reads what the last game used). */
export function newGameSetup(): GameSetup {
  // Verbs missing from the last game come first, so two games cover the whole list.
  const lastVerbs = new Set(readStored(LAST_VERBS_KEY).split(','));
  const verbs = shuffle(
    [
      ...shuffle(VERBS.filter((v) => !lastVerbs.has(v.base))),
      ...shuffle(VERBS.filter((v) => lastVerbs.has(v.base))),
    ].slice(0, VERBS_PER_GAME),
  );
  store(LAST_VERBS_KEY, verbs.map((v) => v.base).join(','));

  const lastScene = readStored(LAST_SCENE_KEY);
  const scene = shuffle(SCENES.filter((s) => s !== lastScene))[0];
  store(LAST_SCENE_KEY, scene);

  // Olive is hard to see on the sunny green field.
  const paints = scene === 'beach' ? PAINTS.filter((p) => p !== OLIVE) : PAINTS;
  return { verbs, scene, paint: shuffle(paints)[0] as CSSProperties };
}
