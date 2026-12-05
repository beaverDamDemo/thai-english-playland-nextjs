export type LessonConfig = {
  num: number;
  color: string;
  colorDark: string;
  title: string;
  tile: string;
  columns: number;
  left: number;
  top: number;
  /** Optional hand-drawn look for the maze; lessons without one keep the plain tile maze. */
  theme?: MazeTheme;
};

export type MazeTheme = 'beach';

export const lessonConfigs: LessonConfig[] = [
  { num: 1, color: '#4CAF50', colorDark: '#388E3C', title: 'Telling Time', tile: '/assets/maze/block.png', columns: 17, left: 10, top: 81 },
  { num: 2, color: '#F44336', colorDark: '#D32F2F', title: 'Family Members', tile: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjMkMzRTUwIiBzdHJva2U9IiMxNjIzMjgiIHN0cm9rZS13aWR0aD0iMiIvPjwvc3ZnPg==', columns: 17, left: 70, top: 81 },
  { num: 3, color: '#EF6C00', colorDark: '#D84315', title: 'Future Forms', tile: '/assets/tinified/tile-brlue-1.png', columns: 17, left: 16, top: 65, theme: 'beach' },
  { num: 4, color: '#2196F3', colorDark: '#1976D2', title: 'Forms of Be', tile: '/assets/tinified/tile-green-2.png', columns: 19, left: 4, top: 51 },
  { num: 5, color: '#9C27B0', colorDark: '#7B1FA2', title: 'Questions', tile: '/assets/tinified/tile-green-1.png', columns: 19, left: 80, top: 54 },
  { num: 6, color: '#009688', colorDark: '#00796B', title: 'Pronouns', tile: '/assets/tinified/tile-brown-2.png', columns: 19, left: 82, top: 37 },
  { num: 7, color: '#E91E63', colorDark: '#C2185B', title: 'Pronouns (He/She)', tile: '/assets/tinified/tile-green-2.png', columns: 21, left: 3, top: 37 },
  { num: 8, color: '#3F51B5', colorDark: '#303F9F', title: 'Place Prepositions', tile: '/assets/maze/block.png', columns: 21, left: 84, top: 25 },
  { num: 9, color: '#795548', colorDark: '#5D4037', title: 'Present Simple', tile: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMzIiIGhlaWdodD0iMzIiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PHJlY3Qgd2lkdGg9IjMyIiBoZWlnaHQ9IjMyIiBmaWxsPSIjM0IyNzI2IiBzdHJva2U9IiMxOTE5MTkiIHN0cm9rZS13aWR0aD0iMiIvPjwvc3ZnPg==', columns: 21, left: 38, top: 22 },
];

export function getLessonConfig(lessonNumber: number): LessonConfig | undefined {
  return lessonConfigs.find((config) => config.num === lessonNumber);
}

export function getBackgroundGradient(color: string, colorDark: string, theme?: MazeTheme): string {
  // Beach: sky at the top, sea in the middle, sand at the bottom.
  if (theme === 'beach') {
    return 'linear-gradient(180deg, #8fd8f2 0%, #c9eef7 30%, #4fb6d8 31%, #1e8fb8 62%, #f2d9a2 63%, #e8c582 100%)';
  }
  return `linear-gradient(135deg, ${color} 0%, ${colorDark} 100%)`;
}