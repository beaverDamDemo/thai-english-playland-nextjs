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
 * Thai zone names match the ones on the Settings page.
 */
export const ZONE_BADGES: Array<{
  zoneId: CurriculumZoneId;
  id: string;
  title: string;
  titleTh: string;
  zoneTh: string;
}> = [
  { zoneId: 'starter', id: 'zone_starter', title: 'Starter Star', titleTh: 'ดาวเด่นผู้เริ่มต้น', zoneTh: 'โซนผู้เริ่มต้น' },
  { zoneId: 'everyday-vocabulary', id: 'zone_chiang_mai', title: 'Chiang Mai Champion', titleTh: 'แชมป์เชียงใหม่', zoneTh: 'โซนเชียงใหม่' },
  { zoneId: 'basic-grammar', id: 'zone_golden_baht', title: 'Golden Baht Master', titleTh: 'เซียนบาททองคำ', zoneTh: 'โซนคาสิโน' },
  { zoneId: 'building-sentences', id: 'zone_phuket', title: 'Phuket Pro', titleTh: 'มือโปรภูเก็ต', zoneTh: 'โซนภูเก็ต' },
  { zoneId: 'verbs-communication', id: 'zone_pattaya', title: 'Pattaya Hero', titleTh: 'ฮีโร่พัทยา', zoneTh: 'โซนพัทยา' },
];

export type AchievementDef = {
  id: string;
  title: string;
  /** Thai title, shown under the English one. */
  titleTh: string;
  description: string;
  /** Thai description, shown under the English one. */
  descriptionTh: string;
  icon: string;
  category: AchievementCategory;
  sortOrder: number;
};

// Full list of achievements in the app.
// IDs are stable slugs; do not rename once in production.
export const ACHIEVEMENTS: AchievementDef[] = [
  // Streaks (awarded via per-answer events)
  { id: 'streak_5', title: 'On Fire', titleTh: 'ไฟลุก!', description: '5 correct answers in a row', descriptionTh: 'ตอบถูก 5 ข้อติดกัน', icon: '🔥', category: 'streak', sortOrder: 10 },
  { id: 'streak_10', title: 'Unstoppable', titleTh: 'หยุดไม่อยู่!', description: '10 correct answers in a row', descriptionTh: 'ตอบถูก 10 ข้อติดกัน', icon: '⚡', category: 'streak', sortOrder: 11 },
  { id: 'streak_15', title: 'Legendary', titleTh: 'ระดับตำนาน', description: '15 correct answers in a row', descriptionTh: 'ตอบถูก 15 ข้อติดกัน', icon: '💫', category: 'streak', sortOrder: 12 },

  // Consecutive days
  { id: 'days_3', title: 'Getting Started', titleTh: 'เริ่มต้นได้สวย', description: 'Play 3 days in a row', descriptionTh: 'เล่น 3 วันติดกัน', icon: '📅', category: 'days', sortOrder: 20 },
  { id: 'days_7', title: 'Week Warrior', titleTh: 'นักสู้ประจำสัปดาห์', description: 'Play 7 days in a row', descriptionTh: 'เล่น 7 วันติดกัน', icon: '🗓️', category: 'days', sortOrder: 21 },
  { id: 'days_30', title: 'Month Master', titleTh: 'เจ้าแห่งเดือน', description: 'Play 30 days in a row', descriptionTh: 'เล่น 30 วันติดกัน', icon: '👑', category: 'days', sortOrder: 22 },

  // Lesson milestones (combined across modes)
  { id: 'lessons_1', title: 'First Steps', titleTh: 'ก้าวแรก', description: 'Complete your first lesson', descriptionTh: 'เรียนจบบทเรียนแรก', icon: '🎓', category: 'lessons', sortOrder: 30 },
  { id: 'lessons_3', title: 'Apprentice', titleTh: 'นักเรียนฝึกหัด', description: 'Complete 3 lessons', descriptionTh: 'เรียนจบ 3 บทเรียน', icon: '📘', category: 'lessons', sortOrder: 31 },
  { id: 'lessons_10', title: 'Scholar', titleTh: 'ยอดนักเรียน', description: 'Complete 10 lessons', descriptionTh: 'เรียนจบ 10 บทเรียน', icon: '📚', category: 'lessons', sortOrder: 32 },

  // Correct totals
  { id: 'correct_50', title: 'Sharp Mind', titleTh: 'หัวไว', description: '50 correct answers total', descriptionTh: 'ตอบถูกรวม 50 ข้อ', icon: '🎯', category: 'totals', sortOrder: 40 },
  { id: 'correct_100', title: 'Century Club', titleTh: 'ชมรมร้อยข้อ', description: '100 correct answers total', descriptionTh: 'ตอบถูกรวม 100 ข้อ', icon: '💯', category: 'totals', sortOrder: 41 },
  { id: 'correct_200', title: 'Brainiac', titleTh: 'อัจฉริยะ', description: '200 correct answers total', descriptionTh: 'ตอบถูกรวม 200 ข้อ', icon: '🧠', category: 'totals', sortOrder: 42 },

  // Special
  { id: 'explorer', title: 'Explorer', titleTh: 'นักสำรวจ', description: `Play a lesson in all ${curriculumZones.length} zones`, descriptionTh: `เล่นบทเรียนครบทั้ง ${curriculumZones.length} โซน`, icon: '🧭', category: 'special', sortOrder: 50 },
  { id: 'perfect_lesson', title: 'Flawless', titleTh: 'ไร้ที่ติ', description: 'Complete a lesson with no wrong answers', descriptionTh: 'เรียนจบบทเรียนโดยไม่ตอบผิดเลย', icon: '✨', category: 'special', sortOrder: 51 },
  { id: 'comeback', title: 'Comeback Kid', titleTh: 'กลับมาสู้', description: 'Answer correctly after 3 wrong in a row', descriptionTh: 'ตอบถูกหลังจากตอบผิด 3 ข้อติดกัน', icon: '🔄', category: 'special', sortOrder: 52 },

  // Zone badges (finish every playable lesson in a zone), then all of them
  ...ZONE_BADGES.map((badge, index): AchievementDef => {
    const zone = curriculumZones.find((z) => z.id === badge.zoneId);
    return {
      id: badge.id,
      title: badge.title,
      titleTh: badge.titleTh,
      description: `Finish every lesson in ${zone?.title ?? badge.zoneId}`,
      descriptionTh: `เรียนจบทุกบทเรียนใน${badge.zoneTh}`,
      icon: zone?.icon ?? '🏅',
      category: 'zones',
      sortOrder: 60 + index,
    };
  }),
  { id: 'grand_tour', title: 'Grand Tour', titleTh: 'ทัวร์ครบทุกที่', description: 'Finish every lesson in every zone', descriptionTh: 'เรียนจบทุกบทเรียนในทุกโซน', icon: '🗺️', category: 'zones', sortOrder: 70 },
];
