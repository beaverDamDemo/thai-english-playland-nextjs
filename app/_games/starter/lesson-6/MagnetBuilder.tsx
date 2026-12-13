'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Fragment, useEffect, useRef, useState } from 'react';
import MusicToggle from '../../../_components/MusicToggle';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { STAGES } from './stages';
import { makeQuestions, type NumberEntry, type Question } from './rounds';
import styles from './MagnetBuilder.module.css';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';

/** How long the "✓ 5 = five" line shows before the next question. */
const NEXT_QUESTION_MS = 750;
const FLY_MS = 560;

/** The magnet flying from its button to its spot on the picture. */
type Flyer = {
  entry: NumberEntry;
  mode: Question['mode'];
  from: DOMRect;
  dx: number;
  dy: number;
};

/** Sparks where a piece just snapped on (SVG units). */
type Spark = { x: number; y: number; id: number };

const SPARK_DIRECTIONS = Array.from({ length: 8 }, (_, index) => {
  const angle = (index / 8) * Math.PI * 2;
  return { dx: Math.cos(angle) * 9, dy: Math.sin(angle) * 9 };
});

/** A random object for the level, never the one it built last time. */
function pickBuild(stage: number, previous?: number): number {
  const count = STAGES[stage].builds.length;
  if (count < 2) return 0;
  const offset = 1 + Math.floor(Math.random() * (count - 1));
  return previous === undefined ? Math.floor(Math.random() * count) : (previous + offset) % count;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function MagnetBuilderContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('numbers');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => STAGES.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(STAGES.map(() => false));
  const [stageIndex, setStageIndex] = useState(0);
  const [buildIndex, setBuildIndex] = useState(0);
  const lastBuildRef = useRef(new Map<number, number>());
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [placed, setPlaced] = useState(0);
  const [locked, setLocked] = useState(false);
  const [wrongCount, setWrongCount] = useState(0);
  const [flyer, setFlyer] = useState<Flyer | null>(null);
  const [spark, setSpark] = useState<Spark | null>(null);
  const [lastPlaced, setLastPlaced] = useState<NumberEntry | null>(null);
  const timeoutRef = useRef<number | undefined>(undefined);
  const flyerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const ghostRef = useRef<SVGGElement>(null);
  const magnetRefs = useRef(new Map<number, HTMLButtonElement>());

  const stage = STAGES[stageIndex];
  const build = stage.builds[buildIndex] ?? stage.builds[0];
  const total = build.pieces.length;
  const stageDone = placed >= total;
  const question = questions && !stageDone ? questions[placed] : null;
  const lessonComplete = stageDone && finishedLevels.every(Boolean);

  useEffect(() => {
    pingLessonOpen('starter');
    return () => window.clearTimeout(timeoutRef.current);
  }, []);

  // Questions are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? STAGES.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      setStageIndex(start);
      chooseBuild(start);
      setQuestions(makeQuestions(STAGES[start].numbers));
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  // Listening questions say the number as soon as they appear.
  const listenWord = question?.mode === 'listen' && !locked ? question.target.en : null;
  useEffect(() => {
    if (listenWord) speak(listenWord);
  }, [listenWord, placed]);

  // An object is saved as finished when its last piece is on.
  useEffect(() => {
    if (!stageDone || finishedLevelsRef.current[stageIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === stageIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }, [stageDone, stageIndex, save]);

  useEffect(() => {
    if (stageDone) speak(`Great job! You built the ${build.object}!`);
  }, [stageDone, build.object]);

  // Fly the magnet, then snap its piece on.
  useEffect(() => {
    const element = flyerRef.current;
    if (!flyer || !element) return;
    const animation = element.animate(
      [
        { transform: 'translate(0, 0) scale(1) rotate(0deg)' },
        { transform: `translate(${flyer.dx * 0.5}px, ${flyer.dy * 0.5 - 40}px) scale(0.8) rotate(-8deg)`, offset: 0.5 },
        { transform: `translate(${flyer.dx}px, ${flyer.dy}px) scale(0.3) rotate(0deg)`, opacity: 0.6 },
      ],
      { duration: FLY_MS, easing: 'ease-in', fill: 'forwards' },
    );
    let cancelled = false;
    animation.finished.then(() => {
      if (!cancelled) land();
    }, () => undefined);
    return () => {
      cancelled = true;
      animation.cancel();
    };
    // land() only reads state that is fixed while the magnet flies.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flyer]);

  function pieceCenter(index: number): { x: number; y: number; screen: DOMRect | null } {
    const piece = ghostRef.current?.children[index] as SVGGElement | undefined;
    if (!piece) return { x: 50, y: 57, screen: null };
    const box = piece.getBBox();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2, screen: piece.getBoundingClientRect() };
  }

  function land(): void {
    if (!question) return;
    const { x, y } = pieceCenter(placed);
    setFlyer(null);
    setSpark({ x, y, id: placed + stageIndex * 100 });
    setLastPlaced(question.target);
    setPlaced(placed + 1);
    timeoutRef.current = window.setTimeout(() => {
      setLocked(false);
      setLastPlaced(null);
    }, NEXT_QUESTION_MS);
  }

  function chooseNumber(entry: NumberEntry): void {
    if (!question || locked || stageDone) return;
    const button = magnetRefs.current.get(entry.value);

    if (entry.value !== question.target.value) {
      recordAnswer('starter', false);
      setWrongCount((count) => count + 1);
      // Wrong magnets push away and spring back, like magnets that repel.
      if (button && !reducedMotion()) {
        const side = Math.random() < 0.5 ? -1 : 1;
        button.animate(
          [
            { transform: 'none' },
            { transform: `translate(${side * 10}px, 22px) rotate(${side * 9}deg)`, offset: 0.3 },
            { transform: `translate(${side * -3}px, -4px) rotate(${side * -3}deg)`, offset: 0.7 },
            { transform: 'none' },
          ],
          { duration: 520, easing: 'ease-out' },
        );
      }
      return;
    }

    recordAnswer('starter', true);
    setLocked(true);
    setWrongCount(0);
    speak(question.target.en);
    const target = pieceCenter(placed).screen;
    if (!button || !target || reducedMotion()) {
      land();
      return;
    }
    const from = button.getBoundingClientRect();
    setFlyer({
      entry,
      mode: question.mode,
      from,
      dx: target.left + target.width / 2 - (from.left + from.width / 2),
      dy: target.top + target.height / 2 - (from.top + from.height / 2),
    });
  }

  function chooseBuild(stage: number): void {
    const next = pickBuild(stage, lastBuildRef.current.get(stage));
    lastBuildRef.current.set(stage, next);
    setBuildIndex(next);
  }

  function startStage(index: number): void {
    window.clearTimeout(timeoutRef.current);
    setStageIndex(index);
    chooseBuild(index);
    setQuestions(makeQuestions(STAGES[index].numbers));
    setPlaced(0);
    setLocked(false);
    setWrongCount(0);
    setFlyer(null);
    setSpark(null);
    setLastPlaced(null);
  }

  function nextStage(): void {
    const order = STAGES.map((_, offset) => (stageIndex + 1 + offset) % STAGES.length);
    const open = order.find((index) => !finishedLevelsRef.current[index]);
    startStage(open ?? (stageIndex + 1) % STAGES.length);
  }

  if (!progressLoaded || !questions) return <LessonStateLoading error={loadError} />;

  const alive = build.alive;
  const completedLevels = finishedLevels.filter(Boolean).length;

  return (
    <main className={styles.page}>
      <header
        className={lessonHeaderStyles.header}
        data-game="starter"
        style={{ '--game-bg': '#0e7490', '--game-bg-dark': '#0b4a5e' } as React.CSSProperties}
      >
        <Link href="/zones/starter" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle} id="magnet-builder-title">
          Number Magnets
        </h1>
        <span className={styles.stageTag}>
          LEVEL {stageIndex + 1}/{STAGES.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}

      <section className={styles.game} aria-labelledby="magnet-builder-title">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol
          className={styles.levels}
          aria-label={`Levels completed: ${completedLevels} of ${STAGES.length}`}
        >
          {STAGES.map((levelStage, index) => {
            const done = finishedLevels[index];
            const current = index === stageIndex;
            const label = (
              <>
                <span className={styles.levelNumber}>{done ? '✓' : index + 1}</span>
                <span className={styles.levelRange}>{levelStage.range}</span>
              </>
            );
            return (
              <li
                key={levelStage.range}
                className={`${styles.level} ${current ? styles.levelCurrent : done ? styles.levelDone : ''}`}
                aria-current={current ? 'step' : undefined}
              >
                {current ? (
                  label
                ) : (
                  <button type="button" className={styles.levelButton} onClick={() => startStage(index)}>
                    {label}
                  </button>
                )}
              </li>
            );
          })}
        </ol>

        <div className={styles.layout}>
          <div className={styles.workshop}>
            <svg
              ref={svgRef}
              className={styles.canvas}
              viewBox="0 0 100 114"
              role="img"
              aria-label={`${build.object}: ${placed} of ${total} magnet pieces placed`}
            >
              <g ref={ghostRef} className={styles.ghost}>
                {build.pieces.map((shapes, index) => (
                  <g key={index}>{shapes.map((shape, part) => <Fragment key={part}>{shape}</Fragment>)}</g>
                ))}
              </g>
              <g className={stageDone ? `${styles.alive} ${alive.whole ?? ''}` : undefined}>
                {build.pieces.slice(0, placed).map((shapes, index) => (
                  <g
                    key={`${stageIndex}-${buildIndex}-${index}`}
                    className={
                      stageDone
                        ? alive.pieces?.[index]
                        : index === placed - 1
                          ? styles.snap
                          : undefined
                    }
                  >
                    {shapes.map((shape, part) => <Fragment key={part}>{shape}</Fragment>)}
                  </g>
                ))}
                {stageDone ? alive.extra : null}
              </g>
              {spark && !stageDone ? (
                <g key={spark.id} className={styles.spark} aria-hidden="true">
                  {SPARK_DIRECTIONS.map((direction, index) => (
                    <circle
                      key={index}
                      cx={spark.x}
                      cy={spark.y}
                      r={1.8}
                      fill={index % 2 ? '#ffd43b' : '#fff'}
                      style={{ '--dx': `${direction.dx}px`, '--dy': `${direction.dy}px` } as React.CSSProperties}
                    />
                  ))}
                </g>
              ) : null}
            </svg>
            <div className={styles.progressBar} aria-hidden="true">
              <div className={styles.progressFill} style={{ width: `${(placed / total) * 100}%` }} />
            </div>
            <p className={styles.objectName}>
              Build the {build.object} · <span lang="th">สร้าง{build.objectTh}</span> · {placed}/
              {total}
            </p>
          </div>

          <div className={styles.play}>
            {stageDone ? (
              <div className={styles.completion} role="status">
                <p>
                  {lessonComplete
                    ? 'Amazing! You can count all the way to 1000!'
                    : `The ${build.object} is finished!`}
                </p>
                <p lang="th" className={styles.thai}>
                  {lessonComplete ? 'เยี่ยมมาก! นับถึง 1000 ได้แล้ว!' : `สร้าง${build.objectTh}เสร็จแล้ว!`}
                </p>
                {lessonComplete ? (
                  <Link href="/zones/starter" className={styles.nextButton}>
                    Return to Starter Zone · กลับไปหน้าบทเรียน
                  </Link>
                ) : (
                  <button type="button" className={styles.nextButton} onClick={nextStage}>
                    Next object · ชิ้นต่อไป <span aria-hidden="true">→</span>
                  </button>
                )}
              </div>
            ) : question ? (
              <>
                <div className={styles.prompt} aria-live="polite">
                  <p className={styles.promptLabel}>
                    {question.mode === 'listen'
                      ? 'Listen and find the number · ฟังแล้วหาตัวเลข'
                      : 'Find the magnet · หาแม่เหล็ก'}
                  </p>
                  <div className={styles.promptRow}>
                    {question.mode === 'listen' ? (
                      <button
                        type="button"
                        className={styles.bigListenButton}
                        onClick={() => speak(question.target.en)}
                        aria-label="Listen to the number again"
                      >
                        🔊
                      </button>
                    ) : (
                      <>
                        <p className={styles.promptNumber}>{question.target.value}</p>
                        <button
                          type="button"
                          className={styles.listenButton}
                          onClick={() => speak(question.target.en)}
                          aria-label="Listen to the number"
                        >
                          🔊
                        </button>
                      </>
                    )}
                  </div>
                  {lastPlaced ? (
                    <p className={styles.feedback}>
                      ✓ {lastPlaced.value} = {lastPlaced.en}
                    </p>
                  ) : showsHint(wrongCount) ? (
                    <p className={styles.feedback}>{HINT_TEXT}</p>
                  ) : wrongCount > 0 ? (
                    <p className={styles.feedbackWrong}>Try again · ลองอีกครั้ง</p>
                  ) : (
                    <p className={styles.feedback}>&nbsp;</p>
                  )}
                </div>

                <div className={styles.magnets} role="group" aria-label="Number magnets">
                  {question.options.map((entry) => (
                    <button
                      key={`${placed}-${entry.value}`}
                      ref={(element) => {
                        if (element) magnetRefs.current.set(entry.value, element);
                        else magnetRefs.current.delete(entry.value);
                      }}
                      type="button"
                      className={`${styles.magnet} ${flyer?.entry.value === entry.value ? styles.magnetGone : ''} ${
                        showsHint(wrongCount) && !locked && entry.value === question.target.value ? hintStyles.shine : ''
                      }`}
                      disabled={locked}
                      onClick={() => chooseNumber(entry)}
                    >
                      {question.mode === 'listen' ? (
                        <span className={styles.magnetNumber}>{entry.value}</span>
                      ) : (
                        <>
                          <span className={styles.magnetWord}>{entry.en}</span>
                          <span lang="th" className={styles.magnetThai}>
                            {entry.th}
                          </span>
                        </>
                      )}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {flyer ? (
        <div
          ref={flyerRef}
          className={`${styles.magnet} ${styles.flyer}`}
          style={{
            left: flyer.from.left,
            top: flyer.from.top,
            width: flyer.from.width,
            height: flyer.from.height,
          }}
          aria-hidden="true"
        >
          {flyer.mode === 'listen' ? (
            <span className={styles.magnetNumber}>{flyer.entry.value}</span>
          ) : (
            <>
              <span className={styles.magnetWord}>{flyer.entry.en}</span>
              <span className={styles.magnetThai}>{flyer.entry.th}</span>
            </>
          )}
        </div>
      ) : null}
    </main>
  );
}

export default function MagnetBuilder() {
  return (
    <>
      <MagnetBuilderContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
