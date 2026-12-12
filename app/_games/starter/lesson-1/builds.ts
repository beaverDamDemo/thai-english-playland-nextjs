// Letter Crane: the things the player can build. Plain data, safe to import anywhere
// (the server validates saved progress against these ids). The drawings live in
// buildArt.ts, which only the Phaser scene loads.

export type BuildId =
  | 'tuktuk'
  | 'boat'
  | 'elephant'
  | 'balloon'
  | 'train'
  | 'robot'
  | 'temple'
  | 'rocket'
  | 'bicycle'
  | 'airplane'
  | 'dragon'
  | 'helicopter'
  | 'castle'
  | 'giraffe'
  | 'whale'
  | 'dinosaur';

export type BuildInfo = {
  id: BuildId;
  /** English name, spoken and shown when the build comes alive. */
  name: string;
  th: string;
  emoji: string;
};

export const BUILDS: BuildInfo[] = [
  { id: 'tuktuk', name: 'tuk-tuk', th: 'ตุ๊กตุ๊ก', emoji: '🛺' },
  { id: 'boat', name: 'boat', th: 'เรือหางยาว', emoji: '🚤' },
  { id: 'elephant', name: 'elephant', th: 'ช้าง', emoji: '🐘' },
  { id: 'balloon', name: 'balloon', th: 'บอลลูน', emoji: '🎈' },
  { id: 'train', name: 'train', th: 'รถไฟ', emoji: '🚂' },
  { id: 'robot', name: 'robot', th: 'หุ่นยนต์', emoji: '🤖' },
  { id: 'temple', name: 'temple', th: 'วัด', emoji: '🛕' },
  { id: 'rocket', name: 'rocket', th: 'จรวด', emoji: '🚀' },
  { id: 'bicycle', name: 'bicycle', th: 'จักรยาน', emoji: '🚲' },
  { id: 'airplane', name: 'airplane', th: 'เครื่องบิน', emoji: '✈️' },
  { id: 'dragon', name: 'dragon', th: 'มังกร', emoji: '🐉' },
  { id: 'helicopter', name: 'helicopter', th: 'เฮลิคอปเตอร์', emoji: '🚁' },
  { id: 'castle', name: 'castle', th: 'ปราสาท', emoji: '🏰' },
  { id: 'giraffe', name: 'giraffe', th: 'ยีราฟ', emoji: '🦒' },
  { id: 'whale', name: 'whale', th: 'ปลาวาฬ', emoji: '🐳' },
  { id: 'dinosaur', name: 'dinosaur', th: 'ไดโนเสาร์', emoji: '🦖' },
];

export const BUILD_IDS = BUILDS.map((build) => build.id);

export function isBuildId(value: unknown): value is BuildId {
  return typeof value === 'string' && (BUILD_IDS as string[]).includes(value);
}

export function buildInfo(id: BuildId): BuildInfo {
  return BUILDS.find((build) => build.id === id) ?? BUILDS[0];
}

/**
 * The next surprise: something not built yet, picked at random. Once everything has
 * been built, anything but the one just made.
 */
export function pickBuild(collected: string[], last: BuildId | null, random: () => number = Math.random): BuildId {
  const fresh = BUILD_IDS.filter((id) => !collected.includes(id));
  const pool = fresh.length ? fresh : BUILD_IDS.filter((id) => id !== last);
  return pool[Math.floor(random() * pool.length)] ?? BUILD_IDS[0];
}
