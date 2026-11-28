// Shared by server and browser: the popup looks up titles and icons here.
import { curriculumZones, type CurriculumZoneId } from '@/app/_games/curriculum';

export type AchievementCategory =
  | 'streak'
  | 'days'
  | 'lessons'
  | 'totals'
  | 'special'
  | 'zones';

/**
 * One badge per curriculum zone, for finishing every playable lesson in it.
 * Keyed by zone id (not slug), and the achievement ids are stable: don't rename them.
 */
export const ZONE_BADGES: Array<{ zoneId: CurriculumZoneId; id: string; title: string }> = [
  { zoneId: 'starter', id: 'zone_starter', title: 'Starter Star' },
  { zoneId: 'everyday-vocabulary', id: 'zone_chiang_mai', title: 'Chiang Mai Champion' },
  { zoneId: 'basic-grammar', id: 'zone_golden_baht', title: 'Golden Baht Master' },
  { zoneId: 'building-sentences', id: 'zone_phuket', title: 'Phuket Pro' },
  { zoneId: 'verbs-communication', id: 'zone_pattaya', title: 'Pattaya Hero' },
];

export type AchievementDef = {
  id: string;
  title: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  sortOrder: number;
};

// Full list of achievements in the app.
// IDs are stable slugs; do not rename once in production.
export const ACHIEVEMENTS: AchievementDef[] = [
  // Streaks (awarded via per-answer events - deferred integration)
  { id: 'streak_5', title: 'On Fire', description: '5 correct answers in a row', icon: '🔥', category: 'streak', sortOrder: 10 },
  { id: 'streak_10', title: 'Unstoppable', description: '10 correct answers in a row', icon: '⚡', category: 'streak', sortOrder: 11 },
  { id: 'streak_15', title: 'Legendary', description: '15 correct answers in a row', icon: '💫', category: 'streak', sortOrder: 12 },

  // Consecutive days
  { id: 'days_3', title: 'Getting Started', description: 'Play 3 days in a row', icon: '📅', category: 'days', sortOrder: 20 },
  { id: 'days_7', title: 'Week Warrior', description: 'Play 7 days in a row', icon: '🗓️', category: 'days', sortOrder: 21 },
  { id: 'days_30', title: 'Month Master', description: 'Play 30 days in a row', icon: '👑', category: 'days', sortOrder: 22 },

  // Lesson milestones (combined across modes)
  { id: 'lessons_1', title: 'First Steps', description: 'Complete your first lesson', icon: '🎓', category: 'lessons', sortOrder: 30 },
  { id: 'lessons_3', title: 'Apprentice', description: 'Complete 3 lessons', icon: '📘', category: 'lessons', sortOrder: 31 },
  { id: 'lessons_10', title: 'Scholar', description: 'Complete 10 lessons', icon: '📚', category: 'lessons', sortOrder: 32 },

  // Correct totals
  { id: 'correct_50', title: 'Sharp Mind', description: '50 correct answers total', icon: '🎯', category: 'totals', sortOrder: 40 },
  { id: 'correct_100', title: 'Century Club', description: '100 correct answers total', icon: '💯', category: 'totals', sortOrder: 41 },
  { id: 'correct_200', title: 'Brainiac', description: '200 correct answers total', icon: '🧠', category: 'totals', sortOrder: 42 },

  // Special (some deferred until per-answer events are integrated)
  { id: 'explorer', title: 'Explorer', description: `Play a lesson in all ${curriculumZones.length} zones`, icon: '🧭', category: 'special', sortOrder: 50 },
  { id: 'perfect_lesson', title: 'Flawless', description: 'Complete a lesson with no wrong answers', icon: '✨', category: 'special', sortOrder: 51 },
  { id: 'comeback', title: 'Comeback Kid', description: 'Answer correctly after 3 wrong in a row', icon: '🔄', category: 'special', sortOrder: 52 },

  // Zone badges (finish every playable lesson in a zone), then all of them
  ...ZONE_BADGES.map((badge, index): AchievementDef => {
    const zone = curriculumZones.find((z) => z.id === badge.zoneId);
    return {
      id: badge.id,
      title: badge.title,
      description: `Finish every lesson in ${zone?.title ?? badge.zoneId}`,
      icon: zone?.icon ?? '🏅',
      category: 'zones',
      sortOrder: 60 + index,
    };
  }),
  { id: 'grand_tour', title: 'Grand Tour', description: 'Finish every lesson in every zone', icon: '🗺️', category: 'zones', sortOrder: 70 },
];
