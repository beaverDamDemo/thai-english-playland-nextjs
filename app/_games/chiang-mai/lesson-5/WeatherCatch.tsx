'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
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
import { showsHint } from '@/app/_games/starter/_components/hint';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { speak } from '@/app/_lib/client/speech';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { CHIANG_MAI_LESSON_COUNT } from '@/app/_games/curriculum';
import styles from './WeatherCatch.module.css';
import {
  CATCHES_PER_ROUND,
  LEVELS,
  ROUNDS_PER_LEVEL,
  WEATHER,
  makeTargets,
  nextFalling,
  type WeatherId,
} from './weather';

/** Where in Chiang Mai the round happens, what time of day, and who catches. */
const PLACES = ['temple', 'rice', 'gate', 'river'] as const;
const TIMES = ['morning', 'noon', 'sunset'] as const;
const KIDS = ['🧒🏻', '👧🏽', '👦🏻', '👧🏻', '🧒🏽', '👦🏽'] as const;
const CATCHERS = ['basket', 'bucket', 'net'] as const;

const PLACE_NAMES: Record<(typeof PLACES)[number], { en: string; th: string }> = {
  temple: { en: 'Doi Suthep', th: 'ดอยสุเทพ' },
  rice: { en: 'Rice Fields', th: 'ทุ่งนา' },
  gate: { en: 'Tha Phae Gate', th: 'ประตูท่าแพ' },
  river: { en: 'Ping River', th: 'แม่น้ำปิง' },
};

type Look = {
  place: (typeof PLACES)[number];
  time: (typeof TIMES)[number];
  kid: (typeof KIDS)[number];
  catcher: (typeof CATCHERS)[number];
};

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices = items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

function randomLook(previous?: Look): Look {
  return {
    place: pick(PLACES, previous?.place),
    time: pick(TIMES, previous?.time),
    kid: pick(KIDS, previous?.kid),
    catcher: pick(CATCHERS),
  };
}

/** One picture falling. Positions are fractions of the sky: 0 left/top, 1 right/bottom. */
type Falling = { key: number; weather: WeatherId; picture: string; x: number; y: number; speed: number };

/** A label that floats up from the basket after a catch, so it works without sound. */
type Popup = { key: number; x: number; text: string; ok: boolean };

type Phase = 'ready' | 'playing' | 'done';

/** The basket's rim: pictures this low and this close are caught. */
const CATCH_TOP = 0.8;
const CATCH_BOTTOM = 0.95;
const CATCH_HALF_WIDTH = 0.11;
/** How fast the basket moves, in sky widths per second. */
const BASKET_SPEED = 1.6;
/** Right pictures fall this much slower while they shine. */
const HINT_SLOWDOWN = 0.6;
const HINT_TEXT = 'Catch the one that is shining. · รับอันที่มีแสง';

/** One falling picture in the level-finished celebration. */
type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

const CELEBRATION_MS = 3200;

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

/** What the banner says, in English and Thai, and what is read aloud. */
function bannerText(levelIndex: number, target: WeatherId) {
  const weather = WEATHER[target];
  if (LEVELS[levelIndex].banner === 'sentence') {
    return {
      en: `It's ${weather.word} today!`,
      sub: `Catch the ${weather.word} weather.`,
      th: `วันนี้${weather.thai}`,
      spoken: `It's ${weather.word} today!`,
    };
  }
  return {
    en: `Catch: ${weather.word}`,
    sub: '',
    th: `รับ: ${weather.thai}`,
    spoken: `Catch ${weather.word}!`,
  };
}

function WeatherCatchContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('weather');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [targets, setTargets] = useState<WeatherId[] | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('ready');
  const [look, setLook] = useState<Look>({ place: 'temple', time: 'morning', kid: '🧒🏻', catcher: 'basket' });

  const [items, setItems] = useState<Falling[]>([]);
  const [basketX, setBasketX] = useState(0.5);
  const [caught, setCaught] = useState<string[]>([]);
  const [misses, setMisses] = useState(0);
  const [popups, setPopups] = useState<Popup[]>([]);
  const [bump, setBump] = useState(0);
  const [drops, setDrops] = useState<Drop[] | null>(null);

  // The game loop reads and writes these, so it never sees stale state.
  const itemsRef = useRef<Falling[]>([]);
  const basketRef = useRef(0.5);
  const aimRef = useRef(0.5);
  const holdRef = useRef(0);
  const caughtRef = useRef<string[]>([]);
  const missesRef = useRef(0);
  const nextKey = useRef(1);
  const skyRef = useRef<HTMLDivElement | null>(null);
  const timers = useRef<number[]>([]);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  const target = targets?.[roundIndex];
  const level = LEVELS[levelIndex];
  const isLastRound = roundIndex === ROUNDS_PER_LEVEL - 1;
  const roundDone = phase === 'done';
  const levelComplete = roundDone && isLastRound;
  const lessonComplete = levelComplete && finishedLevels.every(Boolean);
  const hinting = phase === 'playing' && showsHint(misses);

  function later(fn: () => void, ms: number): void {
    timers.current.push(window.setTimeout(fn, ms));
  }

  useEffect(() => {
    pingLessonOpen();
    // `later` only ever adds to this one array.
    const pending = timers.current;
    return () => {
      pending.forEach((id) => window.clearTimeout(id));
      window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  /** Set up a round: empty sky, basket in the middle, a new place; wait for Start. */
  function startRound(index: number): void {
    itemsRef.current = [];
    caughtRef.current = [];
    missesRef.current = 0;
    basketRef.current = 0.5;
    aimRef.current = 0.5;
    setItems([]);
    setCaught([]);
    setMisses(0);
    setPopups([]);
    setBasketX(0.5);
    setRoundIndex(index);
    setPhase('ready');
    setLook((previous) => randomLook(previous));
  }

  // Targets are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      setLevelIndex(start);
      setTargets(makeTargets(start));
      setProgressLoaded(true);
      startRound(0);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  function addPopup(x: number, text: string, ok: boolean): void {
    const key = nextKey.current++;
    setPopups((list) => [...list, { key, x, text, ok }]);
    later(() => setPopups((list) => list.filter((popup) => popup.key !== key)), 1300);
  }

  function celebrate(): void {
    const emojis = LEVELS[levelIndex].weather.flatMap((id) => WEATHER[id].pictures);
    setDrops(makeDrops(emojis));
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
  }

  /** A level is saved as finished when its last round is cleared. */
  function finishLevel(): void {
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function handleCatch(item: Falling, wanted: WeatherId): void {
    const word = WEATHER[item.weather].word;
    if (item.weather === wanted) {
      recordAnswer(true);
      missesRef.current = 0;
      setMisses(0);
      caughtRef.current = [...caughtRef.current, item.picture];
      setCaught(caughtRef.current);
      addPopup(basketRef.current, `✓ ${word}`, true);
      if (caughtRef.current.length >= CATCHES_PER_ROUND) {
        itemsRef.current = [];
        setItems([]);
        setPhase('done');
        speak([word, `Great! It's ${word}!`]);
        if (isLastRound) {
          finishLevel();
          celebrate();
        }
      } else {
        speak(word);
      }
      return;
    }
    recordAnswer(false);
    missesRef.current += 1;
    setMisses(missesRef.current);
    setBump((value) => value + 1);
    addPopup(basketRef.current, `✗ ${word} · catch ${WEATHER[wanted].word}!`, false);
    speak(word);
  }

  // The game loop: pictures fall, the basket glides to where it is aimed, catches count.
  useEffect(() => {
    if (phase !== 'playing' || !target) return;
    let frame = 0;
    let last = performance.now();
    let sinceSpawn = level.spawnMs * 0.6;

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;

      if (holdRef.current !== 0) {
        aimRef.current = Math.min(0.94, Math.max(0.06, aimRef.current + holdRef.current * BASKET_SPEED * dt));
      }
      const gap = aimRef.current - basketRef.current;
      const step = BASKET_SPEED * dt;
      basketRef.current += Math.abs(gap) <= step ? gap : Math.sign(gap) * step;

      sinceSpawn += dt * 1000;
      if (sinceSpawn >= level.spawnMs) {
        sinceSpawn = 0;
        const next = nextFalling(levelIndex, target);
        itemsRef.current.push({
          key: nextKey.current++,
          weather: next.id,
          picture: next.picture,
          x: 0.08 + Math.random() * 0.84,
          y: -0.08,
          speed: (1 / level.fallSeconds) * (0.85 + Math.random() * 0.3),
        });
      }

      const slow = showsHint(missesRef.current);
      const kept: Falling[] = [];
      for (const item of itemsRef.current) {
        const speed = slow && item.weather === target ? item.speed * HINT_SLOWDOWN : item.speed;
        const y = item.y + speed * dt;
        const inBasket =
          y >= CATCH_TOP && y <= CATCH_BOTTOM && Math.abs(item.x - basketRef.current) <= CATCH_HALF_WIDTH;
        if (inBasket) {
          handleCatch(item, target);
          if (caughtRef.current.length >= CATCHES_PER_ROUND) return;
          continue;
        }
        if (y < 1.1) kept.push({ ...item, y });
      }
      itemsRef.current = kept;
      setItems(kept);
      setBasketX(basketRef.current);
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // The loop reads everything else through refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, target, levelIndex]);

  // Arrow keys move the basket while playing.
  useEffect(() => {
    if (phase !== 'playing') return;
    const down = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') holdRef.current = -1;
      else if (event.key === 'ArrowRight') holdRef.current = 1;
      else return;
      event.preventDefault();
    };
    const up = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') holdRef.current = 0;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      holdRef.current = 0;
    };
  }, [phase]);

  // On a phone the next button sits below the sky: bring it into view.
  useEffect(() => {
    if (!roundDone) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [roundDone]);

  function aimAt(event: PointerEvent<HTMLDivElement>): void {
    if (phase !== 'playing') return;
    if (event.pointerType !== 'mouse' && event.buttons === 0 && event.type === 'pointermove') return;
    const rect = skyRef.current?.getBoundingClientRect();
    if (!rect) return;
    aimRef.current = Math.min(0.94, Math.max(0.06, (event.clientX - rect.left) / rect.width));
  }

  function play(): void {
    if (!target) return;
    speak(bannerText(levelIndex, target).spoken);
    setPhase('playing');
  }

  function startLevel(index: number): void {
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
    setLevelIndex(index);
    setTargets(makeTargets(index));
    startRound(0);
  }

  function nextRound(): void {
    if (isLastRound) {
      // On to the next level that isn't finished yet (or simply the next one).
      const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
      const open = order.find((index) => !finishedLevelsRef.current[index]);
      startLevel(open ?? (levelIndex + 1) % LEVELS.length);
      return;
    }
    startRound(roundIndex + 1);
  }

  if (!progressLoaded || !target) return <LessonStateLoading error={loadError} />;

  const weather = WEATHER[target];
  const banner = bannerText(levelIndex, target);
  const completedLevels = finishedLevels.filter(Boolean).length;
  const place = PLACE_NAMES[look.place];

  return (
    <main className={styles.page}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/chiang-mai" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Catch the Weather</h1>
        <span className={styles.lessonTag}>
          LEVEL {levelIndex + 1}/{LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}
      {drops && (
        <div className={styles.celebration} aria-hidden="true">
          <div className={styles.burst}>
            <p className={styles.burstText}>
              {lessonComplete ? 'Weather expert!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'เก่งเรื่องอากาศมาก!' : 'ผ่านด่านแล้ว!'}</span>
            </p>
          </div>
          {drops.map((drop, index) => (
            <span
              key={index}
              className={styles.fallingItem}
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

      <section className={styles.workspace} aria-label="Catch the weather game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol
          className={styles.levels}
          aria-label={`Levels completed: ${completedLevels} of ${LEVELS.length}`}
        >
          {LEVELS.map((item, index) => {
            const done = finishedLevels[index];
            const active = index === levelIndex;
            const label = (
              <>
                <span className={styles.levelNumber}>{done ? '✓' : index + 1}</span>
                <span className={styles.levelName}>
                  {item.title} <span lang="th">{item.titleTh}</span>
                </span>
              </>
            );
            return (
              <li
                key={item.title}
                className={`${styles.level} ${active ? styles.levelCurrent : done ? styles.levelDone : ''}`}
                aria-current={active ? 'step' : undefined}
              >
                {active ? (
                  label
                ) : (
                  <button className={styles.levelButton} type="button" onClick={() => startLevel(index)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {/* The banner: always on screen, so the game works with the sound off. */}
        <div key={`banner-${levelIndex}-${roundIndex}`} className={styles.banner} aria-live="polite">
          {level.banner === 'picture' && (
            <span className={styles.bannerPicture} aria-hidden="true">
              {weather.pictures[0]}
            </span>
          )}
          <span className={styles.bannerText}>
            <strong>{banner.en}</strong>
            {banner.sub && <span className={styles.bannerSub}>{banner.sub}</span>}
            <span lang="th" className={styles.bannerThai}>
              {banner.th}
            </span>
          </span>
          <button
            className={styles.hearButton}
            type="button"
            aria-label="Hear it again"
            onClick={() => speak(banner.spoken)}
          >
            🔊
          </button>
        </div>

        <div className={styles.infoRow}>
          <div className={styles.roundDots} role="img" aria-label={`Round ${roundIndex + 1} of ${ROUNDS_PER_LEVEL}`}>
            {Array.from({ length: ROUNDS_PER_LEVEL }, (_, index) => (
              <span
                key={index}
                className={`${styles.roundDot} ${index < roundIndex || (index === roundIndex && roundDone) ? styles.roundDotDone : ''} ${index === roundIndex ? styles.roundDotCurrent : ''}`}
              />
            ))}
          </div>
          <ol className={styles.catches} aria-label={`Caught ${caught.length} of ${CATCHES_PER_ROUND}`}>
            {Array.from({ length: CATCHES_PER_ROUND }, (_, index) => (
              <li key={index} className={caught[index] ? styles.catchFilled : ''}>
                {caught[index] ?? ''}
              </li>
            ))}
          </ol>
        </div>

        <div
          ref={skyRef}
          className={`${styles.sky} ${phase === 'playing' ? styles.skyPlaying : ''}`}
          data-place={look.place}
          data-time={look.time}
          data-weather={roundDone ? target : undefined}
          onPointerDown={aimAt}
          onPointerMove={aimAt}
        >
          <span className={styles.placeName}>
            📍 {place.en} · <span lang="th">{place.th}</span>
          </span>
          <span className={styles.landscape} aria-hidden="true" />
          <span className={styles.weatherLayer} aria-hidden="true" />

          {items.map((item) => (
            <span
              key={item.key}
              className={`${styles.drop} ${hinting && item.weather === target ? `${hintStyles.shine} ${styles.dropShine}` : ''}`}
              style={{ left: `${item.x * 100}%`, top: `${item.y * 100}%` }}
              aria-hidden="true"
            >
              {item.picture}
            </span>
          ))}

          {popups.map((popup) => (
            <span
              key={popup.key}
              className={`${styles.popup} ${popup.ok ? styles.popupOk : styles.popupBad}`}
              style={{ left: `${popup.x * 100}%` }}
            >
              {popup.text}
            </span>
          ))}

          <span
            key={`catcher-${bump}`}
            className={`${styles.catcher} ${bump > 0 ? styles.catcherBump : ''}`}
            data-catcher={look.catcher}
            style={{ left: `${basketX * 100}%` }}
            aria-hidden="true"
          >
            <span className={styles.kid}>{look.kid}</span>
            <span className={styles.container} />
          </span>

          {phase === 'ready' && (
            <div className={styles.overlay}>
              <button className={styles.startButton} type="button" onClick={play}>
                ▶ Go! · <span lang="th">เริ่ม</span>
              </button>
              <p className={styles.overlayHint}>
                Move your finger to move the {look.catcher}. ·{' '}
                <span lang="th">เลื่อนนิ้วเพื่อขยับ</span>
              </p>
            </div>
          )}
          {roundDone && (
            <div className={styles.overlay}>
              <p className={styles.doneText}>
                <span aria-hidden="true">{weather.pictures[0]}</span> It&apos;s {weather.word}!
                <span lang="th">{weather.thai}</span>
              </p>
            </div>
          )}
        </div>

        <p className={`${styles.status} ${hinting ? styles.statusHint : ''}`} aria-live="polite">
          {hinting ? HINT_TEXT : phase === 'playing' ? `Catch only “${weather.word}”. · รับเฉพาะ “${weather.thai}”` : '\u00a0'}
        </p>

        {phase === 'playing' && (
          <div className={styles.moveButtons}>
            {(
              [
                [-1, '◀', 'Move left'],
                [1, '▶', 'Move right'],
              ] as const
            ).map(([direction, arrow, label]) => (
              <button
                key={direction}
                type="button"
                className={styles.moveButton}
                aria-label={label}
                onPointerDown={() => {
                  holdRef.current = direction;
                }}
                onPointerUp={() => {
                  holdRef.current = 0;
                }}
                onPointerLeave={() => {
                  holdRef.current = 0;
                }}
                onPointerCancel={() => {
                  holdRef.current = 0;
                }}
              >
                {arrow}
              </button>
            ))}
          </div>
        )}

        {roundDone && !lessonComplete ? (
          <button
            ref={(node) => {
              nextRef.current = node;
            }}
            className={styles.nextButton}
            type="button"
            onClick={nextRound}
          >
            {isLastRound ? 'Next level · ด่านต่อไป' : 'Next round · รอบต่อไป'} →
          </button>
        ) : null}
        {lessonComplete ? (
          <Link
            ref={(node) => {
              nextRef.current = node;
            }}
            href="/zones/chiang-mai"
            className={styles.nextButton}
          >
            All done! · กลับไปหน้าบทเรียน
          </Link>
        ) : null}
      </section>
    </main>
  );
}

export default function WeatherCatch() {
  return (
    <>
      <WeatherCatchContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
