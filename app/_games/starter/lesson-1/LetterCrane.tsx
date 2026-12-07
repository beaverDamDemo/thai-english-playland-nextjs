'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import * as Phaser from 'phaser';
import MusicToggle from '../../../_components/MusicToggle';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak, stopSpeaking } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import { CraneScene, type CraneMode } from './craneScene';
import { BLOCKS_PER_BUILDING, BUILDINGS, buildRounds, buildingRange, letterInfo, type Round } from './letters';
import styles from './LetterCrane.module.css';

const ARROW_KEYS = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' } as const;

/** Taller than wide on the screen (a phone held upright) gets the portrait site. */
function pickMode(element: HTMLElement): CraneMode {
  const available = window.innerHeight - element.getBoundingClientRect().top - 120;
  return element.clientWidth / Math.max(1, available) < 0.95 ? 'portrait' : 'landscape';
}

function firstUnfinished(finished: boolean[]): number {
  const index = finished.indexOf(false);
  return index === -1 ? 0 : index;
}

function LetterCraneContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('alphabet');
  const [finished, setFinished] = useState<boolean[]>(() => BUILDINGS.map(() => false));
  const finishedRef = useRef(finished);
  const [buildingIndex, setBuildingIndex] = useState(0);
  const buildingRef = useRef(0);
  const [ready, setReady] = useState(false);
  const [phase, setPhase] = useState<'playing' | 'built'>('playing');
  const [round, setRound] = useState<{ round: Round; index: number } | null>(null);
  const [showTip, setShowTip] = useState(true);
  const [mode, setMode] = useState<CraneMode | null>(null);
  /** True only on the visit where the last building gets finished. */
  const [justCompletedLesson, setJustCompletedLesson] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const completionRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<CraneScene | null>(null);

  const lessonComplete = finished.every(Boolean);

  useEffect(() => {
    pingLessonOpen('starter');
    return () => stopSpeaking();
  }, []);

  // Saved progress decides where the visit starts: the first building not built yet.
  useEffect(() => {
    if (!loaded) return;
    const saved = initialState?.finishedBuildings ?? BUILDINGS.map(() => false);
    const timeoutId = window.setTimeout(() => {
      finishedRef.current = saved;
      setFinished(saved);
      buildingRef.current = firstUnfinished(saved);
      setBuildingIndex(buildingRef.current);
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

  const onBuildingDone = useCallback(() => {
    const next = finishedRef.current.map((done, index) => done || index === buildingRef.current);
    if (!finishedRef.current.every(Boolean) && next.every(Boolean)) setJustCompletedLesson(true);
    finishedRef.current = next;
    setFinished(next);
    save({ finishedBuildings: next });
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
            scene.startBuilding(buildingRef.current, buildRounds(buildingRef.current), finishedRef.current);
          },
          onRoundStart: (nextRound, index) => setRound({ round: nextRound, index }),
          onAttempt: (correct) => recordAnswer('starter', correct),
          onFirstTouch: () => setShowTip(false),
          onBuildingDone,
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
  }, [mode, onBuildingDone]);

  // On a phone the finished-building panel is below the crane: bring it into view.
  useEffect(() => {
    if (phase !== 'built') return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    completionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [phase]);

  function openBuilding(index: number): void {
    buildingRef.current = index;
    setBuildingIndex(index);
    setPhase('playing');
    setRound(null);
    sceneRef.current?.startBuilding(index, buildRounds(index), finishedRef.current);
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

  const nextBuilding = finished.indexOf(false);
  const stageStyle = mode
    ? ({ '--stage-ratio': `${CraneScene.size(mode).width} / ${CraneScene.size(mode).height}` } as CSSProperties)
    : undefined;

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
          BUILDING {buildingIndex + 1}/{BUILDINGS.length}
        </span>
        <MusicToggle />
      </header>
      {justCompletedLesson && <UnlockToast />}

      <section className={styles.game} aria-labelledby="letter-crane-title">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={styles.buildings} aria-label={`Buildings finished: ${finished.filter(Boolean).length} of ${BUILDINGS.length}`}>
          {BUILDINGS.map((building, index) => {
            const done = finished[index];
            const current = index === buildingIndex;
            const label = (
              <>
                <span className={styles.buildingIcon} aria-hidden="true">
                  {done ? '✓' : index + 1}
                </span>
                <span>{buildingRange(index)}</span>
              </>
            );
            return (
              <li
                key={building.letters.join('')}
                className={`${styles.building} ${current ? styles.buildingCurrent : done ? styles.buildingDone : ''}`}
                aria-current={current ? 'step' : undefined}
              >
                {current ? (
                  label
                ) : (
                  <button type="button" className={styles.buildingButton} onClick={() => openBuilding(index)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        {showTip && phase === 'playing' && (
          <p className={styles.tip} lang="th">
            ลากตะขอไปหยิบตัวอักษรตามป้าย แล้ววางบนตึก
          </p>
        )}

        <div
          ref={stageRef}
          className={styles.stage}
          style={stageStyle}
          tabIndex={0}
          role="application"
          aria-label="Letter crane. Drag the hook to a letter block, let go to grab it, then drop it on the building. Keyboard: arrow keys move the hook, Space grabs and drops."
          onKeyDown={(event) => onKey(event, true)}
          onKeyUp={(event) => onKey(event, false)}
        />
        <p className={styles.srOnly} aria-live="polite">
          {phase === 'built'
            ? `Building ${buildingRange(buildingIndex)} finished.`
            : round
              ? `Block ${round.index + 1} of ${BLOCKS_PER_BUILDING}. ${round.round.describe}.`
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
              aria-label="Blocks on the building"
              aria-valuemin={0}
              aria-valuemax={BLOCKS_PER_BUILDING}
              aria-valuenow={round?.index ?? 0}
            >
              <div className={styles.progressFill} style={{ width: `${((round?.index ?? 0) / BLOCKS_PER_BUILDING) * 100}%` }} />
            </div>
          </div>
        ) : (
          <div ref={completionRef} className={styles.completion} role="status">
            <p className={styles.completionTitle}>
              {lessonComplete && nextBuilding === -1 ? 'The whole city is built! 🎉' : 'Building finished! 🎉'}
              <span lang="th" className={styles.thai}>
                {lessonComplete && nextBuilding === -1 ? 'สร้างเมืองเสร็จทั้งหมดแล้ว!' : 'สร้างตึกเสร็จแล้ว!'}
              </span>
            </p>
            <ul className={styles.words} aria-label="Letters in this building">
              {BUILDINGS[buildingIndex].letters.map((letter) => {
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
            {nextBuilding === -1 ? (
              <Link href="/zones/starter" className={styles.nextButton}>
                Back to Starter · กลับไปหน้าบทเรียน
              </Link>
            ) : (
              <button type="button" className={styles.nextButton} onClick={() => openBuilding(nextBuilding)}>
                Next building · ตึกต่อไป <span aria-hidden="true">→</span>
              </button>
            )}
          </div>
        )}
      </section>
    </main>
  );
}

export default function LetterCrane() {
  return (
    <>
      <LetterCraneContent />
      <GameStatsFooter game="starter" totalLessons={7} />
    </>
  );
}
