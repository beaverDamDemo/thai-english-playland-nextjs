'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { pingLessonOpen, recordAnswer, saveProgressDelta } from '@/app/_lib/client/progress';
import { PATTAYA_LESSON_COUNT } from '@/app/_games/curriculum';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { useNextLessonNumber } from '@/app/_games/starter/_components/UnlockToast';
import MazeHeader from '../../maze/_components/MazeHeader';
import styles from './Directions.module.css';
import {
  getSlot,
  makeQuestions,
  makeTown,
  OPPOSITE_WHY,
  ROADS,
  SLOTS,
  START,
  type Point,
  type Question,
  type SlotId,
  type Town,
} from './town';

const PASS_SCORE = 5;
const TITLE = 'Places and Directions';
/** The map is 1.45 times taller than it is wide; y values are % of its height. */
const MAP_RATIO = 1.45;
const WALK_SPEED = 38; // % of the map's width per second

type Answer = { picked: SlotId; correct: boolean };
type Walker = { pos: Point; angle: number };

/** Heading in degrees, 0 = up the screen, 90 = right. */
function headingOf(from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = (to.y - from.y) * MAP_RATIO;
  return (Math.atan2(dx, -dy) * 180) / Math.PI;
}

function distanceOf(from: Point, to: Point): number {
  return Math.hypot(to.x - from.x, (to.y - from.y) * MAP_RATIO);
}

function DirectionsGame() {
  const nextLesson = useNextLessonNumber();
  const [town, setTown] = useState<Town | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [walkDone, setWalkDone] = useState(false);
  const [phase, setPhase] = useState<'play' | 'done'>('play');
  const [walker, setWalker] = useState<Walker>({ pos: START, angle: 0 });
  const animRef = useRef<number | null>(null);
  const savedRef = useRef(false);

  const question = questions[qIndex];

  const newGame = useCallback(() => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    setTown(makeTown());
    setQuestions(makeQuestions());
    setQIndex(0);
    setScore(0);
    setAnswer(null);
    setWalkDone(false);
    setPhase('play');
    setWalker({ pos: START, angle: 0 });
    savedRef.current = false;
    pingLessonOpen();
  }, []);

  // Random town and questions on the client only (Math.random would differ on the server).
  useEffect(() => {
    const timer = setTimeout(newGame, 0);
    return () => {
      clearTimeout(timer);
      if (animRef.current) cancelAnimationFrame(animRef.current);
    };
  }, [newGame]);

  /** Walks the walker along a route, turning at each corner. */
  const walk = useCallback((route: Point[], onArrive: () => void) => {
    if (animRef.current) cancelAnimationFrame(animRef.current);
    const legs = route.slice(1).map((to, i) => ({ from: route[i], to, length: distanceOf(route[i], to) }));
    let leg = 0;
    let travelled = 0;
    let last: number | null = null;

    const step = (time: number) => {
      const dt = last === null ? 0 : (time - last) / 1000;
      last = time;
      travelled += dt * WALK_SPEED;
      while (leg < legs.length && travelled >= legs[leg].length) {
        travelled -= legs[leg].length;
        leg++;
      }
      if (leg >= legs.length) {
        const final = legs[legs.length - 1];
        setWalker({ pos: final.to, angle: headingOf(final.from, final.to) });
        animRef.current = null;
        onArrive();
        return;
      }
      const { from, to, length } = legs[leg];
      const t = length === 0 ? 1 : travelled / length;
      setWalker({
        pos: { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t },
        angle: headingOf(from, to),
      });
      animRef.current = requestAnimationFrame(step);
    };

    setWalker({ pos: route[0], angle: headingOf(route[0], route[1]) });
    animRef.current = requestAnimationFrame(step);
  }, []);

  const goNext = useCallback(() => {
    setAnswer(null);
    setWalkDone(false);
    setWalker({ pos: START, angle: 0 });
    if (qIndex + 1 >= questions.length) {
      setPhase('done');
    } else {
      setQIndex(qIndex + 1);
    }
  }, [qIndex, questions.length]);

  const submit = useCallback(
    (picked: SlotId) => {
      if (!question || answer) return;
      const correct = picked === question.target;
      recordAnswer(correct);
      if (correct) setScore((s) => s + 1);
      setAnswer({ picked, correct });

      const finish = () => {
        setWalkDone(true);
        if (correct) setTimeout(goNext, 1100);
      };
      // Show the way: the walker walks to the right place (no walk for "opposite").
      if (question.kind === 'opposite') {
        setTimeout(finish, 500);
      } else {
        walk(getSlot(question.target).route, finish);
      }
    },
    [answer, goNext, question, walk],
  );

  // Answers are saved one by one in submit; this only marks the lesson finished.
  useEffect(() => {
    if (phase !== 'done' || savedRef.current) return;
    savedRef.current = true;
    const passed = score >= PASS_SCORE;
    void saveProgressDelta({
      total_moves_earned: score,
      unlocked_lessons: passed ? 6 : undefined,
      completed: passed,
    });
  }, [phase, score]);

  if (!town || !question) {
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <MazeHeader score={0} title={TITLE} backHref="/zones/pattaya" />
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const passed = score >= PASS_SCORE;
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <MazeHeader score={score} title={TITLE} backHref="/zones/pattaya" />
          <div className={styles.endPanel}>
            <div className={styles.endIcon} aria-hidden="true">
              {passed ? '🗺️' : '🧭'}
            </div>
            <h2 className={styles.endTitle}>{passed ? 'You found your way!' : 'Lost in Pattaya!'}</h2>
            <p className={styles.endText}>
              {score} / {questions.length} correct.
            </p>
            <p className={styles.endText}>
              {passed
                ? nextLesson !== undefined && `🔓 Lesson ${nextLesson} unlocked!`
                : `Get at least ${PASS_SCORE} right to pass.`}
            </p>
            <div className={styles.btnRow}>
              <button type="button" onClick={newGame} className={styles.btn}>
                Play again
              </button>
              <Link href="/zones/pattaya" className={`${styles.btn} ${styles.btnSecondary}`}>
                Back to map
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const target = town[question.target];
  const from = question.kind === 'opposite' ? town[question.from] : null;
  let prompt: string;
  let promptTh: string;
  if (question.kind === 'follow') {
    prompt = getSlot(question.target).directions;
    promptTh = getSlot(question.target).directionsTh;
  } else if (question.kind === 'opposite') {
    prompt = `What is opposite the ${from!.emoji} ${from!.en}?`;
    promptTh = `อะไรอยู่ตรงข้ามกับ${from!.th}`;
  } else {
    prompt = `How do you get to the ${target.emoji} ${target.en}?`;
    promptTh = `ไป${target.th}อย่างไร`;
  }
  const hint =
    question.kind === 'say' ? 'Choose the right directions.' : 'Tap the place on the map.';
  const why =
    question.kind === 'opposite' ? OPPOSITE_WHY : getSlot(question.target).why;

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <MazeHeader score={score} title={TITLE} backHref="/zones/pattaya" />

        <div className={styles.hud}>
          <span className={styles.chip}>
            Question {qIndex + 1} / {questions.length}
          </span>
          <span className={styles.chip}>⭐ {score}</span>
        </div>

        <div className={styles.questionPanel}>
          {question.kind === 'follow' && <p className={styles.kicker}>📍 Follow the directions</p>}
          <p className={styles.questionText}>{prompt}</p>
          <p className={styles.questionThai} lang="th">
            {promptTh}
          </p>
          {question.kind === 'say' ? (
            <div className={styles.options}>
              {question.options.map((id) => {
                const isRight = id === question.target;
                const state = !answer
                  ? ''
                  : isRight
                    ? styles.optionRight
                    : id === answer.picked
                      ? styles.optionWrong
                      : styles.optionDim;
                return (
                  <button
                    key={id}
                    type="button"
                    className={`${styles.option} ${state}`}
                    onClick={() => submit(id)}
                    disabled={answer !== null}
                  >
                    {getSlot(id).directions}
                  </button>
                );
              })}
            </div>
          ) : (
            !answer && <p className={styles.hint}>{hint}</p>
          )}
          {answer && (
            <p className={answer.correct ? styles.feedbackRight : styles.feedbackWrong} role="status">
              {answer.correct
                ? `✓ Yes! The ${target.emoji} ${target.en}.`
                : `✗ It's the ${target.emoji} ${target.en}. ${why}`}
            </p>
          )}
          {answer && !answer.correct && walkDone && (
            <button type="button" className={`${styles.btn} ${styles.nextBtn}`} onClick={goNext}>
              Next ▶
            </button>
          )}
        </div>

        <TownMap
          town={town}
          question={question}
          answer={answer}
          walker={walker}
          onPick={question.kind === 'say' ? undefined : submit}
        />
      </div>
    </div>
  );
}

function TownMap({
  town,
  question,
  answer,
  walker,
  onPick,
}: {
  town: Town;
  question: Question;
  answer: Answer | null;
  walker: Walker;
  onPick?: (id: SlotId) => void;
}) {
  const { mainX, cross1Y, cross2Y, beachY, startY, width } = ROADS;
  const y = (v: number) => v * MAP_RATIO; // % of height → SVG units
  const half = width / 2;

  return (
    <div className={styles.map}>
      <svg className={styles.mapArt} viewBox={`0 0 100 ${100 * MAP_RATIO}`} aria-hidden="true">
        <defs>
          <linearGradient id="dirSea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1e8fb8" />
            <stop offset="1" stopColor="#58c6e6" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="100" height={y(100)} fill="#dcebc4" />
        {/* the sea and the beach */}
        <rect x="0" y="0" width="100" height={y(10)} fill="url(#dirSea)" />
        <path
          d={`M0 ${y(10)} Q 12 ${y(9)} 25 ${y(10)} T 50 ${y(10)} T 75 ${y(10)} T 100 ${y(10)} V ${y(beachY - 2.4)} H 0 Z`}
          fill="#f4dfaa"
        />
        {[12, 38, 64, 88].map((wx) => (
          <path key={wx} d={`M${wx} ${y(4)} q 2 -1.6 4 0 q 2 1.6 4 0`} stroke="#ffffff" strokeOpacity="0.6" strokeWidth="0.6" fill="none" />
        ))}
        {/* roads */}
        <g fill="#5b616d">
          <rect x="0" y={y(beachY) - half} width="100" height={width} />
          <rect x="0" y={y(cross2Y) - half} width="100" height={width} />
          <rect x="0" y={y(cross1Y) - half} width="100" height={width} />
          <rect x={mainX - half} y={y(beachY)} width={width} height={y(100) - y(beachY)} />
        </g>
        <g stroke="#ffffff" strokeOpacity="0.75" strokeWidth="0.5" strokeDasharray="2 2">
          <line x1="0" y1={y(beachY)} x2="100" y2={y(beachY)} />
          <line x1="0" y1={y(cross2Y)} x2={mainX - half} y2={y(cross2Y)} />
          <line x1={mainX + half} y1={y(cross2Y)} x2="100" y2={y(cross2Y)} />
          <line x1="0" y1={y(cross1Y)} x2={mainX - half} y2={y(cross1Y)} />
          <line x1={mainX + half} y1={y(cross1Y)} x2="100" y2={y(cross1Y)} />
          <line x1={mainX} y1={y(beachY) + half} x2={mainX} y2={y(100)} />
        </g>
        {/* palm trees along the beach */}
        {[6, 30, 70, 94].map((px) => (
          <text key={px} x={px} y={y(13.2)} fontSize="5" textAnchor="middle">
            🌴
          </text>
        ))}
        <text x={mainX} y={y(startY) + 6.5} fontSize="3" textAnchor="middle" fill="#2f4a55" fontWeight="700">
          You are here
        </text>
        <text x="96" y={y(beachY) - 4.5} fontSize="2.4" textAnchor="end" fill="#8a6d2b" fontWeight="700">
          BEACH ROAD
        </text>
      </svg>

      {SLOTS.map((slot) => {
        const place = town[slot.id];
        const isBeach = slot.id === 'G';
        const isTarget = slot.id === question.target;
        const classes = [styles.building, isBeach ? styles.beachSpot : ''];
        if (question.kind === 'opposite' && slot.id === question.from) classes.push(styles.fromBuilding);
        if (question.kind === 'say' && isTarget) classes.push(styles.askBuilding);
        if (answer && isTarget) classes.push(styles.rightBuilding);
        if (answer && !answer.correct && slot.id === answer.picked && question.kind !== 'say') {
          classes.push(styles.wrongBuilding);
        }
        const style = { left: `${slot.pos.x}%`, top: `${slot.pos.y}%` } as CSSProperties;
        return (
          <button
            key={slot.id}
            type="button"
            className={classes.join(' ')}
            style={style}
            onClick={onPick ? () => onPick(slot.id) : undefined}
            disabled={!onPick || answer !== null}
            aria-label={place.en}
          >
            <span className={styles.buildingEmoji} aria-hidden="true">
              {place.emoji}
            </span>
            <span className={styles.buildingName}>{place.en}</span>
            {question.kind === 'say' && isTarget && !answer && (
              <span className={styles.askBadge} aria-hidden="true">
                ?
              </span>
            )}
          </button>
        );
      })}

      {/* The walker: an arrow showing which way you face, with your left and right. */}
      <div
        className={styles.walker}
        style={{ left: `${walker.pos.x}%`, top: `${walker.pos.y}%`, transform: `translate(-50%, -50%) rotate(${walker.angle}deg)` }}
        aria-hidden="true"
      >
        <span className={styles.walkerArrow} />
        <span className={`${styles.side} ${styles.sideLeft}`} style={{ transform: `translateY(-50%) rotate(${-walker.angle}deg)` }}>
          L
        </span>
        <span className={`${styles.side} ${styles.sideRight}`} style={{ transform: `translateY(-50%) rotate(${-walker.angle}deg)` }}>
          R
        </span>
      </div>
    </div>
  );
}

export default function PlacesDirectionsPage() {
  return (
    <>
      <DirectionsGame />
      <GameStatsFooter game="pattaya" totalLessons={PATTAYA_LESSON_COUNT} />
    </>
  );
}
