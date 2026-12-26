'use client';

// The frame shared by the games (Pattaya, and Night Train in Chiang Mai) with
// three short levels (Clock Tower, Sushi
// Questions, Tuk-Tuk Ride, Night Train): header, level tabs, saved levels, a random theme for
// every level played, the celebration and the buttons at the end. A game only draws one level.

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type ComponentType, type CSSProperties } from 'react';
import MusicToggle from '../../../_components/MusicToggle';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { useZoneTheme } from '@/app/_lib/client/useZoneTheme';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import {
  LessonStateLoading,
  LessonStateSaveError,
} from '@/app/_games/starter/_components/LessonStateNotice';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { speak, stopSpeaking } from '@/app/_lib/client/speech';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { curriculumZones, getZoneHref } from '@/app/_games/curriculum';
import shared from '../../the-golden-baht-casino/lesson-1/BeachTalk.module.css';
import styles from './LevelGame.module.css';

export type Text = { en: string; th: string };
export type LevelTitle = { title: string; titleTh: string };

/** How a level looks: page colours plus whatever the game adds. */
export type Theme = Text & {
  icon: string;
  /** Page background, top and bottom. */
  sky: [string, string];
  /** Buttons and borders: a middle and a dark tone, and a bright edge. */
  accent: string;
  dark: string;
  rim: string;
};

export type LevelProps<T extends Theme> = {
  level: number;
  theme: T;
  /** The level is over: show the result, no more controls. */
  done: boolean;
  /** Call once, with the number of first-try answers. */
  onDone: (firstTry: number, total: number) => void;
};

type LevelLessonId = 'telling-time' | 'questions' | 'future-forms' | 'days-months';

/** The zone the lesson is in now, so a lesson can move without changes here. */
const zoneOf = (lessonId: LevelLessonId) =>
  curriculumZones.find((zone) => zone.lessons.some((lesson) => lesson.id === lessonId))!;

const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
export const pick = <T,>(items: readonly T[]): T => items[Math.floor(Math.random() * items.length)];

/** Timeouts that stop when the level is left. */
export function useLater(): (fn: () => void, ms: number) => void {
  const timers = useRef<number[]>([]);
  useEffect(() => {
    const list = timers.current;
    return () => list.forEach((id) => window.clearTimeout(id));
  }, []);
  return (fn, ms) => {
    timers.current.push(window.setTimeout(fn, ms));
  };
}

/**
 * Right and wrong taps by the Starter rules: a question counts as wrong once, and after two
 * misses the answer shines. `mood` gives a button its wiggle or shine.
 */
export function useAnswers() {
  const later = useLater();
  const [misses, setMisses] = useState(0);
  const [wrongTap, setWrongTap] = useState<string | null>(null);
  const [message, setMessage] = useState<(Text & { ok: boolean }) | null>(null);
  const missed = useRef(false);
  const score = useRef({ firstTry: 0, total: 0 });
  const hint = showsHint(misses);

  return {
    hint,
    misses,
    message,
    score,
    clearMessage: () => setMessage(null),
    wrong(id: string, line: Text) {
      if (!missed.current) recordAnswer(false);
      missed.current = true;
      setMisses((count) => count + 1);
      setMessage({ ...line, ok: false });
      setWrongTap(id);
      later(() => setWrongTap(null), 500);
    },
    /** One step of a question is right; the question itself goes on. */
    step() {
      setMisses(0);
      setMessage(null);
    },
    right(line: Text | null) {
      recordAnswer(true);
      score.current.total += 1;
      if (!missed.current) score.current.firstTry += 1;
      missed.current = false;
      setMisses(0);
      setWrongTap(null);
      setMessage(line && { ...line, ok: true });
    },
    mood: (id: string, isAnswer: boolean) =>
      `${wrongTap === id ? shared.wiggle : ''} ${hint && isAnswer ? hintStyles.shine : ''}`,
  };
}

/** The two-line box under the picture: the hint, the last message, or what to do now. */
export function StatusLine({ answers, prompt, hintLine }: { answers: ReturnType<typeof useAnswers>; prompt: Text; hintLine?: Text }) {
  const { hint, message } = answers;
  const line = hint ? hintLine ?? { en: HINT_EN, th: HINT_TH } : message ?? prompt;
  const tone = message && !hint ? (message.ok ? shared.statusOk : shared.statusError) : '';
  return (
    <p className={`${shared.status} ${tone}`} aria-live="polite">
      {line.en}
      <span lang="th">{line.th}</span>
    </p>
  );
}

/** The name of the theme and how far the level is. */
export function InfoRow({ theme, done, total }: { theme: Theme; done: number; total: number }) {
  return (
    <div className={shared.infoRow}>
      <span className={shared.placeSign}>
        <span aria-hidden="true">{theme.icon}</span> {theme.en} · <span lang="th">{theme.th}</span>
      </span>
      <span className={`${shared.pips} ${styles.pips}`} role="img" aria-label={`${done} of ${total} done`}>
        {Array.from({ length: total }, (_, index) => (
          <span
            key={index}
            className={`${shared.pip} ${index < done ? shared.pipDone : ''} ${index === done ? shared.pipCurrent : ''}`}
          />
        ))}
      </span>
    </div>
  );
}

/** Extra only: nothing is read aloud unless the learner asks for it. */
export function HearButton({ text }: { text: string }) {
  return (
    <button type="button" className={styles.hear} aria-label="Hear it · ฟัง" onClick={() => speak(text)}>
      🔊
    </button>
  );
}

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(emojis: string[]): Drop[] {
  return Array.from({ length: 26 }, (_, index) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.9,
    duration: 1.8 + Math.random() * 1.2,
    size: 22 + Math.random() * 18,
    spin: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 360),
    drift: (Math.random() - 0.5) * 120,
    emoji: emojis[index % emojis.length],
  }));
}

type Props<T extends Theme> = {
  lessonId: LevelLessonId;
  title: string;
  levels: LevelTitle[];
  themes: T[];
  /** Big words when the whole lesson is finished. */
  finale: Text;
  drops: string[];
  /** Draws one level. It is mounted again for every level played. */
  Level: ComponentType<LevelProps<T>>;
};

/** One level being played; `id` changes every time, so the game starts fresh. */
type Play<T> = { id: number; level: number; theme: T };

function LevelGameContent<T extends Theme>({ lessonId, title, levels, themes, finale, drops: emojis, Level }: Props<T>) {
  const zoneTheme = useZoneTheme();
  const zoneHref = getZoneHref(zoneOf(lessonId));
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState(lessonId);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => levels.map(() => false));
  const [play, setPlay] = useState<Play<T> | null>(null);
  const [result, setResult] = useState<{ firstTry: number; total: number } | null>(null);
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const dropTimer = useRef<number | undefined>(undefined);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  useEffect(() => {
    pingLessonOpen();
    return () => {
      window.clearTimeout(dropTimer.current);
      stopSpeaking();
    };
  }, []);

  function startLevel(level: number): void {
    window.clearTimeout(dropTimer.current);
    setDrops(null);
    setResult(null);
    // Never the same look twice in a row.
    setPlay((previous) => ({
      id: (previous?.id ?? 0) + 1,
      level,
      theme: pick(themes.filter((theme) => theme !== previous?.theme)),
    }));
  }

  // Levels are random, so the first one starts in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? levels.map(() => false);
      setFinishedLevels(saved);
      startLevel(Math.max(0, saved.findIndex((done) => !done)));
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startLevel only uses setters, refs and constants.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  // On a phone the next button may sit low: bring it into view.
  useEffect(() => {
    if (!result) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [result]);

  if (!play) return <LessonStateLoading error={loadError} />;

  const { level: current, theme } = play;
  const lessonComplete = result !== null && finishedLevels.every(Boolean);

  function finishLevel(firstTry: number, total: number): void {
    setResult({ firstTry, total });
    setDrops(makeDrops(emojis));
    dropTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
    if (finishedLevels[current]) return;
    const next = finishedLevels.map((done, index) => done || index === current);
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function nextLevel(): void {
    const order = levels.map((_, offset) => (current + 1 + offset) % levels.length);
    startLevel(order.find((index) => !finishedLevels[index]) ?? order[0]);
  }

  return (
    <main
      className={shared.page}
      style={
        {
          '--sky-top': theme.sky[0],
          '--sky-low': theme.sky[1],
          '--accent': theme.accent,
          '--accent-dark': theme.dark,
          '--rim': theme.rim,
        } as CSSProperties
      }
    >
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href={zoneHref} className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>{title}</h1>
        <span className={shared.lessonTag}>
          LEVEL {current + 1}/{levels.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}
      {drops && (
        <div className={shared.celebration} aria-hidden="true">
          <div className={shared.burst}>
            <p className={shared.burstText}>
              {lessonComplete ? finale.en : 'Level done!'}
              <span lang="th">{lessonComplete ? finale.th : 'ผ่านด่านแล้ว!'}</span>
            </p>
          </div>
          {drops.map((drop, index) => (
            <span
              key={index}
              className={shared.fallingItem}
              style={
                {
                  left: `${drop.left}%`,
                  fontSize: drop.size,
                  animationDelay: `${drop.delay}s`,
                  animationDuration: `${drop.duration}s`,
                  '--spin': `${drop.spin}deg`,
                  '--drift': `${drop.drift}px`,
                } as CSSProperties
              }
            >
              {drop.emoji}
            </span>
          ))}
        </div>
      )}

      <section className={shared.workspace} aria-label={`${title} game`}>
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={shared.levels} aria-label={`Levels completed: ${finishedLevels.filter(Boolean).length} of ${levels.length}`}>
          {levels.map((level, index) => {
            const done = finishedLevels[index];
            const active = index === current;
            const label = (
              <>
                <span className={shared.levelNumber}>{done ? '✓' : index + 1}</span>
                <span className={shared.levelName}>
                  {level.title} <span lang="th">{level.titleTh}</span>
                </span>
              </>
            );
            return (
              <li
                key={level.title}
                className={`${shared.level} ${active ? shared.levelCurrent : done ? shared.levelDone : ''}`}
                aria-current={active ? 'step' : undefined}
              >
                {active ? (
                  label
                ) : (
                  <button className={shared.levelButton} type="button" onClick={() => startLevel(index)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        <div key={play.id} className={styles.level}>
          <Level level={current} theme={theme} done={result !== null} onDone={finishLevel} />
        </div>

        {result && (
          <>
            <p className={`${shared.status} ${shared.statusOk}`} aria-live="polite">
              {result.firstTry} of {result.total} right on the first try!
              <span lang="th">
                ถูกตั้งแต่ครั้งแรก {result.firstTry} จาก {result.total}
              </span>
            </p>
            <div className={shared.doneRow}>
              <button className={shared.againButton} type="button" onClick={() => startLevel(current)}>
                ↻ Again · อีกครั้ง
              </button>
              {lessonComplete ? (
                <Link
                  ref={(node) => {
                    nextRef.current = node;
                  }}
                  href={zoneHref}
                  className={shared.nextButton}
                >
                  All done! · กลับ
                </Link>
              ) : (
                <button
                  ref={(node) => {
                    nextRef.current = node;
                  }}
                  className={shared.nextButton}
                  type="button"
                  onClick={nextLevel}
                >
                  Next level · ด่านต่อไป →
                </button>
              )}
            </div>
          </>
        )}
      </section>
    </main>
  );
}

export default function LevelGame<T extends Theme>(props: Props<T>) {
  return (
    <>
      <LevelGameContent {...props} />
      <GameStatsFooter game="pattaya" totalLessons={zoneOf(props.lessonId).lessons.length} />
    </>
  );
}
