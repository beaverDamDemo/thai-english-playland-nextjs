'use client';

import { useEffect, useRef, useState } from 'react';
import { ACHIEVEMENTS, type AchievementDef } from '@/app/_lib/achievementDefs';
import { ACHIEVEMENTS_EARNED_EVENT } from '@/app/_lib/client/achievementEvents';
import { getMusicEnabled } from '@/app/_lib/client/music';
import styles from './AchievementToast.module.css';

// Must match the animation length in AchievementToast.module.css.
const VISIBLE_MS = 4500;

/** A short rising chime. Follows the music setting, like the other game sounds. */
function playChime(): void {
  if (!getMusicEnabled()) return;
  try {
    const audioContext = new window.AudioContext();
    const now = audioContext.currentTime;
    const notes = [659, 784, 1047];
    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const startAt = now + index * 0.12;
      oscillator.type = 'triangle';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.07, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.35);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.36);
      if (index === notes.length - 1) {
        oscillator.onended = () => void audioContext.close();
      }
    });
    void audioContext.resume();
  } catch {
    // Audio is optional; continue silently if the browser does not support it.
  }
}

/**
 * Shows "Achievement unlocked!" for each newly earned achievement, one at a time.
 * Mounted once in the root layout, so it keeps going across page changes.
 */
export default function AchievementToast() {
  const [queue, setQueue] = useState<AchievementDef[]>([]);
  // Ids already shown this session, so a repeated server answer never shows twice.
  const shown = useRef(new Set<string>());

  useEffect(() => {
    const onEarned = (event: Event) => {
      const ids = (event as CustomEvent<string[]>).detail ?? [];
      const defs = ids
        .filter((id) => !shown.current.has(id))
        .map((id) => ACHIEVEMENTS.find((def) => def.id === id))
        .filter((def): def is AchievementDef => def !== undefined);
      if (defs.length === 0) return;
      defs.forEach((def) => shown.current.add(def.id));
      setQueue((current) => [...current, ...defs]);
    };
    window.addEventListener(ACHIEVEMENTS_EARNED_EVENT, onEarned);
    return () => window.removeEventListener(ACHIEVEMENTS_EARNED_EVENT, onEarned);
  }, []);

  const current = queue[0];

  useEffect(() => {
    if (!current) return;
    playChime();
    const timeoutId = window.setTimeout(() => setQueue((q) => q.slice(1)), VISIBLE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [current]);

  if (!current) return null;

  return (
    <div key={current.id} className={styles.toast} role="status" aria-live="polite">
      <span aria-hidden="true" className={styles.icon}>
        {current.icon}
      </span>
      <span className={styles.text}>
        <span className={styles.heading}>
          Achievement unlocked! · <span lang="th">ปลดล็อกความสำเร็จแล้ว!</span>
        </span>
        <span className={styles.title}>
          {current.title} · <span lang="th">{current.titleTh}</span>
        </span>
        <span className={styles.description}>{current.description}</span>
        <span className={styles.description} lang="th">
          {current.descriptionTh}
        </span>
      </span>
    </div>
  );
}
