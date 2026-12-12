'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import * as Phaser from 'phaser';
import MusicToggle from '../../../_components/MusicToggle';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import type { AlphabetState, LessonStates } from '@/app/_games/starter/lessonState';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak, stopSpeaking } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import { BUILDS, buildInfo, isBuildId, pickBuild, type BuildId } from './builds';
import { CraneScene, type CraneMode } from './craneScene';
import { GROUPS, PIECES_PER_BUILD, buildRounds, groupRange, letterInfo, starsFor, type Round } from './letters';
import { pickTheme, type ThemeId } from './themes';
import styles from './LetterCrane.module.css';

const ARROW_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const;

/** Taller than wide on the screen (a phone held upright) gets the portrait site. */
function pickMode(element: HTMLElement): CraneMode {
  const available = window.innerHeight - element.getBoundingClientRect().top - 120;
  return element.clientWidth / Math.max(1, available) < 0.95 ? 'portrait' : 'landscape';
}

function emptyState(): AlphabetState {
  return {
    finishedGroups: GROUPS.map(() => false),
    collected: [],
    bestMs: GROUPS.map(() => null),
  };
}

/** Saves from the old five-building game: a finished lesson stays finished. */
function migrate(saved: LessonStates['alphabet'] | null): AlphabetState {
  if (!saved) return emptyState();
  if ('finishedBuildings' in saved) {
    const state = emptyState();
    if (saved.finishedBuildings.every(Boolean)) state.finishedGroups = GROUPS.map(() => true);
    return state;
  }
  return { ...saved, collected: saved.collected.filter(isBuildId) };
}

/** The next group to play after `from`: the first unfinished one, looking forward first. */
function nextUnfinished(finished: boolean[], from: number): number {
  for (let step = 1; step <= finished.length; step += 1) {
    const index = (from + step) % finished.length;
    if (!finished[index]) return index;
  }
  return -1;
}

function formatTime(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}

function Stars({ count, label }: { count: number; label?: string }) {
  return (
    <span className={styles.stars} role="img" aria-label={label ?? `${count} of 3 stars`}>
      {[0, 1, 2].map((index) => (
        <span key={index} className={index < count ? styles.starOn : styles.starOff} aria-hidden="true">
          ★
        </span>
      ))}
    </span>
  );
}

type Result = { ms: number; stars: number; record: boolean; fresh: boolean; build: BuildId };

function LetterCraneContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('alphabet');
  const [progress, setProgress] = useState<AlphabetState>(emptyState);
  const progressRef = useRef(progress);
  const [groupIndex, setGroupIndex] = useState(0);
  const groupRef = useRef(0);
  const buildRef = useRef<BuildId | null>(null);
  const themeRef = useRef<ThemeId | null>(null);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<'playing' | 'built'>('playing');
  const [round, setRound] = useState<{ round: Round; index: number } | null>(null);
  const [placedCount, setPlacedCount] = useState(0);
  const [showTip, setShowTip] = useState(true);
  const [mode, setMode] = useState<CraneMode | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  /** Stopwatch: starts when the first pile lands, stops when the last piece goes in. */
  const startRef = useRef<number | null>(null);
  const elapsedRef = useRef<number | null>(null);
  const [clock, setClock] = useState<{ start: number | null; elapsed: number | null }>({ start: null, elapsed: null });
  const [now, setNow] = useState(0);
  /** True only on the visit where the last group gets finished. */
  const [justCompletedLesson, setJustCompletedLesson] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const completionRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CraneScene | null>(null);

  const finished = progress.finishedGroups;

  useEffect(() => {
    pingLessonOpen('starter');
    return () => stopSpeaking();
  }, []);

  // Saved progress decides where the visit starts: the first group not finished yet.
  useEffect(() => {
    if (!loaded) return;
    const saved = migrate(initialState);
    const timeoutId = window.setTimeout(() => {
      progressRef.current = saved;
      setProgress(saved);
      const first = saved.finishedGroups.indexOf(false);
      groupRef.current = first === -1 ? 0 : first;
      setGroupIndex(groupRef.current);
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  // The layout is chosen once, when the page opens: turning the phone later only rescales.
  useEffect(() => {
    if (!ready || mode || !stageRef.current) return;
    const element = stageRef.current;
    const timeoutId = window.setTimeout(() => setMode(pickMode(element)), 0);
    return () => window.clearTimeout(timeoutId);
  }, [ready, mode]);

  // The stopwatch ticks while a build is going.
  useEffect(() => {
    if (phase !== 'playing') return;
    const intervalId = window.setInterval(() => setNow(performance.now()), 250);
    return () => window.clearInterval(intervalId);
  }, [phase]);

  /** Starts a new surprise build for a letter group. */
  const startGroup = useCallback((index: number) => {
    const scene = sceneRef.current;
    groupRef.current = index;
    setGroupIndex(index);
    setPhase('playing');
    setRound(null);
    setPlacedCount(0);
    setResult(null);
    startRef.current = null;
    elapsedRef.current = null;
    setClock({ start: null, elapsed: null });
    const build = pickBuild(progressRef.current.collected, buildRef.current);
    const theme = pickTheme(themeRef.current);
    buildRef.current = build;
    themeRef.current = theme;
    scene?.startBuild(index, buildRounds(index), build, theme);
  }, []);

  const onBuildDone = useCallback(() => {
    const index = groupRef.current;
    const build = buildRef.current ?? 'tuktuk';
    const ms = elapsedRef.current ?? (startRef.current ? performance.now() - startRef.current : 0);
    const before = progressRef.current;
    const previous = before.bestMs[index];
    const next: AlphabetState = {
      finishedGroups: before.finishedGroups.map((done, group) => done || group === index),
      collected: before.collected.includes(build) ? before.collected : [...before.collected, build],
      bestMs: before.bestMs.map((best, group) =>
        group === index && ms > 0 && (best === null || ms < best) ? Math.round(ms) : best,
      ),
    };
    if (!before.finishedGroups.every(Boolean) && next.finishedGroups.every(Boolean)) setJustCompletedLesson(true);
    progressRef.current = next;
    setProgress(next);
    save(next);
    setResult({
      ms,
      stars: starsFor(ms),
      record: previous !== null && ms < previous,
      fresh: !before.collected.includes(build),
      build,
    });
    setPhase('built');
  }, [save]);

  useEffect(() => {
    const parent = stageRef.current;
    if (!mode || !parent) return;
    const craneMode = mode;
    const running: { game: Phaser.Game | null; cancelled: boolean } = { game: null, cancelled: false };

    async function start() {
      if (!parent) return;
      const root = getComputedStyle(document.documentElement);
      const family = root.getPropertyValue('--font-fredoka').trim() || "'Trebuchet MS', sans-serif";
      try {
        await document.fonts.load(`700 64px ${family}`);
      } catch {
        // The fallback font is fine.
      }
      if (running.cancelled) return;
      const size = CraneScene.size(craneMode);
      // Draw at the screen's real pixel density (up to 2x) so letters stay sharp.
      const zoom = Math.min(2, Math.max(1, Math.round(((parent.clientWidth * window.devicePixelRatio) / size.width) * 4) / 4));
      const scene = new CraneScene(
        craneMode,
        {
          fontFamily: family,
          onReady: () => {
            sceneRef.current = scene;
            scene.setHint(true);
            startGroup(groupRef.current);
          },
          onRoundStart: (nextRound, index) => {
            if (index === 0 && startRef.current === null) {
              startRef.current = performance.now();
              setClock({ start: startRef.current, elapsed: null });
            }
            setRound({ round: nextRound, index });
          },
          onAttempt: (correct) => recordAnswer('starter', correct),
          onPiecePlaced: (placed, total) => {
            setPlacedCount(placed);
            if (placed >= total && startRef.current !== null) {
              elapsedRef.current = performance.now() - startRef.current;
              setClock({ start: startRef.current, elapsed: elapsedRef.current });
            }
          },
          onFirstTouch: () => setShowTip(false),
          onBuildDone,
          speak,
        },
        zoom,
      );
      running.game = new Phaser.Game({
        type: Phaser.AUTO,
        parent,
        width: size.width * zoom,
        height: size.height * zoom,
        backgroundColor: '#7cc6ee',
        banner: false,
        scene,
        scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
      });
    }

    void start();
    return () => {
      running.cancelled = true;
      sceneRef.current = null;
      running.game?.destroy(true);
      stopSpeaking();
    };
  }, [mode, onBuildDone, startGroup]);

  // On a phone the result panel is below the crane: bring it into view.
  useEffect(() => {
    if (phase !== 'built') return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    completionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [phase]);

  function openGroup(index: number): void {
    startGroup(index);
    stageRef.current?.focus({ preventScroll: true });
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>, pressed: boolean): void {
    const scene = sceneRef.current;
    if (!scene) return;
    if (event.key in ARROW_KEYS) {
      event.preventDefault();
      scene.setKey(ARROW_KEYS[event.key as keyof typeof ARROW_KEYS], pressed);
    } else if ((event.key === ' ' || event.key === 'Enter') && pressed) {
      event.preventDefault();
      if (!event.repeat) scene.act();
    }
  }

  if (!ready) return <LessonStateLoading error={loadError} />;

  const nextGroup = nextUnfinished(finished, groupIndex);
  const lessonComplete = finished.every(Boolean);
  const stageStyle = mode
    ? ({ '--stage-ratio': `${CraneScene.size(mode).width} / ${CraneScene.size(mode).height}` } as CSSProperties)
    : undefined;
  const shownMs = clock.elapsed ?? (clock.start !== null ? Math.max(0, now - clock.start) : 0);
  const built = result ? buildInfo(result.build) : null;

  return (
    <main className={styles.page}>
      <header
        className={lessonHeaderStyles.header}
        data-game="starter"
        style={{ '--game-bg': '#d97706', '--game-bg-dark': '#92400e' } as CSSProperties}
      >
        <Link href="/zones/starter" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle} id="letter-crane-title">
          Letter Crane
        </h1>
        <span className={styles.stageTag}>
          BUILD {groupIndex + 1}/{GROUPS.length}
        </span>
        <MusicToggle />
      </header>
      {justCompletedLesson && <UnlockToast />}

      <section className={styles.game} aria-labelledby="letter-crane-title">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={styles.buildings} aria-label={`Letter groups finished: ${finished.filter(Boolean).length} of ${GROUPS.length}`}>
          {GROUPS.map((group, index) => {
            const done = finished[index];
            const current = index === groupIndex;
            const best = progress.bestMs[index];
            const label = (
              <>
                <span>{groupRange(index)}</span>
                {done && best !== null ? (
                  <Stars count={starsFor(best)} />
                ) : (
                  <span className={styles.buildingIcon} aria-hidden="true">
                    {done ? '✓' : index + 1}
                  </span>
                )}
              </>
            );
            return (
              <li
                key={group.join('')}
                className={`${styles.building} ${current ? styles.buildingCurrent : done ? styles.buildingDone : ''}`}
                aria-current={current ? 'step' : undefined}
              >
                {current ? (
                  label
                ) : (
                  <button type="button" className={styles.buildingButton} onClick={() => openGroup(index)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {showTip && phase === 'playing' && (
          <p className={styles.tip} lang="th">
            ลากตะขอไปหยิบตัวอักษรตามป้าย แล้ววางบนแบบแปลน
          </p>
        )}

        <div
          ref={stageRef}
          className={styles.stage}
          style={stageStyle}
          tabIndex={0}
          role="application"
          aria-label="Letter crane. Drag the hook to a letter piece, let go to grab it, then drop it on the blue blueprint. Keyboard: arrow keys move the hook, Space grabs and drops."
          onKeyDown={(event) => onKey(event, true)}
          onKeyUp={(event) => onKey(event, false)}
        />
        <p className={styles.srOnly} aria-live="polite">
          {phase === 'built' && built
            ? `You built a ${built.name}! Time ${formatTime(result?.ms ?? 0)}.`
            : round
              ? `Piece ${round.index + 1} of ${PIECES_PER_BUILD}. ${round.round.describe}.`
              : ''}
        </p>

        {phase === 'playing' ? (
          <div className={styles.controls}>
            <button
              type="button"
              className={styles.listenButton}
              onClick={() => sceneRef.current?.sayAgain()}
              aria-label="Hear it again"
              title="Hear it again"
            >
              🔊
            </button>
            <div
              className={styles.progress}
              role="progressbar"
              aria-label="Pieces in the build"
              aria-valuemin={0}
              aria-valuemax={PIECES_PER_BUILD}
              aria-valuenow={placedCount}
            >
              <div className={styles.progressFill} style={{ width: `${(placedCount / PIECES_PER_BUILD) * 100}%` }} />
            </div>
            <span className={styles.timer} aria-label={`Time ${formatTime(shownMs)}`}>
              ⏱ {formatTime(shownMs)}
            </span>
          </div>
        ) : (
          result &&
          built && (
            <div ref={completionRef} className={styles.completion} role="status">
              <p className={styles.completionTitle}>
                <span className={styles.builtEmoji} aria-hidden="true">
                  {built.emoji}
                </span>
                <span>
                  {built.name}
                  {result.fresh && <span className={styles.newBadge}>NEW!</span>}
                </span>
                <span lang="th" className={styles.thai}>
                  {built.th}
                </span>
              </p>
              <p className={styles.resultLine}>
                <span>⏱ {formatTime(result.ms)}</span>
                <Stars count={result.stars} />
                {result.record && <span className={styles.record}>New record! · สถิติใหม่!</span>}
              </p>
              <ul className={styles.words} aria-label="Letters in this build">
                {GROUPS[groupIndex].map((letter) => {
                  const info = letterInfo(letter);
                  return (
                    <li key={letter} className={styles.word}>
                      <span className={styles.wordLetter}>
                        {info.upper}
                        {info.lower}
                      </span>
                      <span aria-hidden="true">{info.emoji}</span>
                      <span>{info.word}</span>
                      <span lang="th" className={styles.wordThai}>
                        {info.th}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <div className={styles.resultButtons}>
                <button type="button" className={`${styles.nextButton} ${styles.againButton}`} onClick={() => openGroup(groupIndex)}>
                  <span aria-hidden="true">🔁</span> Again · อีกครั้ง
                </button>
                {nextGroup === -1 ? (
                  <Link href="/zones/starter" className={styles.nextButton}>
                    {lessonComplete ? 'Done! · เสร็จแล้ว' : 'Back · กลับ'}
                  </Link>
                ) : (
                  <button type="button" className={styles.nextButton} onClick={() => openGroup(nextGroup)}>
                    Next · ต่อไป <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            </div>
          )
        )}

        <div className={styles.garage}>
          <p className={styles.garageTitle}>
            <span aria-hidden="true">🧰</span> {progress.collected.length}/{BUILDS.length}
          </p>
          <ul className={styles.garageList} aria-label={`Things you built: ${progress.collected.length} of ${BUILDS.length}`}>
            {BUILDS.map((build) => {
              const have = progress.collected.includes(build.id);
              return (
                <li
                  key={build.id}
                  className={`${styles.garageSlot} ${have ? styles.garageHave : ''}`}
                  title={have ? `${build.name} · ${build.th}` : undefined}
                  aria-label={have ? build.name : 'Not built yet'}
                >
                  <span aria-hidden="true">{have ? build.emoji : '?'}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </main>
  );
}

export default function LetterCrane() {
  return (
    <>
      <LetterCraneContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
