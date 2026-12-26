'use client';

import Link from 'next/link';
import { Suspense, useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { pingLessonOpen, recordAnswer, saveProgressDelta } from '@/app/_lib/client/progress';
import { PATTAYA_LESSON_COUNT } from '@/app/_games/curriculum';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { useNextLessonNumber } from '@/app/_games/starter/_components/UnlockToast';
import MazeHeader from '../../maze/_components/MazeHeader';
import { useThaiQuestion } from '../../maze/_components/useThaiQuestion';
import styles from './NavalBattle.module.css';
import { QUESTIONS, type Question } from './questions';
import { laneScale, PLAYER_BOW, SEA_SCENERY, SHIP_KINDS, ShipArt, type ShipKind } from './scenery';

const TOTAL_QUESTIONS = 8;
const MAX_HP = 3;
const PASS_SCORE = 5;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

type Ship = {
  id: number;
  label: string;
  isCorrect: boolean;
  x: number; // centre, % of arena width
  y: number; // waterline, % of arena height
  vx: number; // % of width per second
  sinking: boolean; // hit by the torpedo
  leaving: boolean; // from an earlier question: sails away, can't be shot
  fadingIn: boolean;
  questionIndex: number;
  flagColor: string;
  kind: ShipKind; // patrol boat, cargo ship, tugboat or longtail boat
  bobDelay: number; // so the ships don't all rock in step
};

type Effect = { id: number; type: 'explosion' | 'splash'; x: number; y: number; scale: number };

type Torpedo = {
  id: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
};

const SHIP_LANES = [44, 57, 70, 83]; // waterlines, % of arena height (far → near)
const LAUNCH = { x: 50, y: 88 }; // torpedo launcher on the player's bow
const TORP_SPEED = 90; // % per second

const FLAG_COLORS = ['#e8453c', '#16a3a8', '#f2b705', '#7d5ba6', '#ef7b2d', '#2f7ad1', '#d6457f', '#3c9d4f'];

function spawnShipsForQuestion(q: Question, questionIndex: number): Ship[] {
  const items = shuffle(q.options.map((opt, i) => ({ opt, isCorrect: i === q.answer })));
  const lanes = shuffle([...SHIP_LANES]);
  const kinds = shuffle(SHIP_KINDS); // all four kinds in every question
  const flagColor = FLAG_COLORS[questionIndex % FLAG_COLORS.length];
  return items.map((item, i) => {
    // Alternate directions so ships cross both ways
    const dir = i % 2 === 0 ? -1 : 1;
    const startX = dir === 1 ? -10 + Math.random() * 10 : 110 - Math.random() * 10;
    const y = lanes[i] ?? SHIP_LANES[i % SHIP_LANES.length];
    return {
      id: Date.now() + i + Math.floor(Math.random() * 1000),
      label: item.opt,
      isCorrect: item.isCorrect,
      x: startX,
      y,
      // further ships look slower, like real ones
      vx: dir * (4 + Math.random() * 3) * laneScale(y),
      sinking: false,
      leaving: false,
      fadingIn: true,
      questionIndex,
      flagColor,
      kind: kinds[i % kinds.length],
      bobDelay: -Math.random() * 3,
    };
  });
}

function PastTenseBattle() {
  const nextLesson = useNextLessonNumber();
  const router = useRouter();
  const searchParams = useSearchParams();
  const timestamp = searchParams.get('t');
  const [questions, setQuestions] = useState<Question[]>(QUESTIONS);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [hp, setHp] = useState(MAX_HP);
  const [ships, setShips] = useState<Ship[]>([]);
  const shipsRef = useRef<Ship[]>([]);
  const [effects, setEffects] = useState<Effect[]>([]);
  const [torpedoes, setTorpedoes] = useState<Torpedo[]>([]);
  const torpedoesRef = useRef<Torpedo[]>([]);
  const [phase, setPhase] = useState<'play' | 'done'>('play');
  const [savedProgress, setSavedProgress] = useState(false);
  // The option a wrong shot went to, shown under the question for a moment
  const [wrongPick, setWrongPick] = useState<string | null>(null);
  const wrongTimerRef = useRef<number | null>(null);
  const animRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const effectIdRef = useRef(0);
  const torpedoIdRef = useRef(0);
  const lockedRef = useRef(false); // one torpedo at a time

  const currentQ = questions[qIndex];
  const thaiQ = useThaiQuestion(currentQ?.q ?? '');

  const handlePlayAgain = useCallback(() => {
    router.push(`/zones/pattaya/lesson-2?t=${Date.now()}`);
  }, [router]);

  // Shuffle questions on the client only (Math.random would differ on the server)
  useEffect(() => {
    setTimeout(() => {
      setQuestions(shuffle(QUESTIONS).slice(0, TOTAL_QUESTIONS));
      pingLessonOpen();
    }, 0);
  }, []);

  // Reset the game when "Play again" changes the timestamp
  useEffect(() => {
    if (!timestamp) return;
    setTimeout(() => {
      setQuestions(shuffle(QUESTIONS).slice(0, TOTAL_QUESTIONS));
      setQIndex(0);
      setScore(0);
      setHp(MAX_HP);
      setShips([]);
      shipsRef.current = [];
      setEffects([]);
      setTorpedoes([]);
      torpedoesRef.current = [];
      setPhase('play');
      setSavedProgress(false);
      setWrongPick(null);
      lockedRef.current = false;
      pingLessonOpen();
    }, 0);
  }, [timestamp]);

  // New question: earlier ships turn away and leave (they can't be shot any more),
  // and four new ships sail in.
  useEffect(() => {
    if (phase !== 'play' || !currentQ) return;
    const isFirstQuestion = qIndex === 0;
    const timer = setTimeout(() => {
      setWrongPick(null);
      const fresh = spawnShipsForQuestion(currentQ, qIndex);
      const leaving = isFirstQuestion
        ? []
        : shipsRef.current
            .filter((s) => !s.sinking)
            .map((s) => ({ ...s, leaving: true, vx: Math.sign(s.vx || 1) * 22 * laneScale(s.y) }));
      shipsRef.current = [...leaving, ...fresh];
      setShips([...shipsRef.current]);
      lockedRef.current = false;
      setTimeout(() => {
        shipsRef.current = shipsRef.current.map((s) => ({ ...s, fadingIn: false }));
        setShips([...shipsRef.current]);
      }, 500);
    }, 300);
    return () => clearTimeout(timer);
  }, [qIndex, phase, currentQ]);

  // Animation loop: move ships and torpedoes
  useEffect(() => {
    if (phase !== 'play') return;

    function tick(time: number) {
      if (lastTimeRef.current === null) lastTimeRef.current = time;
      const dt = Math.min(time - lastTimeRef.current, 100) / 1000;
      lastTimeRef.current = time;

      const nextShips = shipsRef.current
        .map((s) => {
          if (s.sinking) return s;
          const nx = s.x + s.vx * dt;
          let nvx = s.vx;
          // Ships of the current question sail in from off screen, then turn
          // around while still fully visible (so their answers can be read)
          if (!s.leaving) {
            const margin = 7 + 9 * laneScale(s.y); // about half a ship, % of width
            if (nx > 100 - margin && nvx > 0) nvx = -Math.abs(s.vx);
            else if (nx < margin && nvx < 0) nvx = Math.abs(s.vx);
          }
          return { ...s, x: nx, vx: nvx };
        })
        // Leaving ships are dropped once they are off screen
        .filter((s) => !s.leaving || (s.x > -25 && s.x < 125));
      shipsRef.current = nextShips;
      setShips([...nextShips]);

      const nextTorps: Torpedo[] = [];
      for (const t of torpedoesRef.current) {
        const dx = t.targetX - t.x;
        const dy = t.targetY - t.y;
        const dist = Math.hypot(dx, dy);
        const step = TORP_SPEED * dt;
        if (dist <= step) continue; // arrived; the hit is resolved by its timer
        nextTorps.push({ ...t, x: t.x + (dx / dist) * step, y: t.y + (dy / dist) * step });
      }
      torpedoesRef.current = nextTorps;
      setTorpedoes([...nextTorps]);

      animRef.current = requestAnimationFrame(tick);
    }

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      lastTimeRef.current = null;
    };
  }, [phase]);

  const spawnEffect = useCallback((type: Effect['type'], x: number, y: number, scale: number) => {
    const id = effectIdRef.current++;
    setEffects((prev) => [...prev, { id, type, x, y, scale }]);
    window.setTimeout(() => {
      setEffects((prev) => prev.filter((e) => e.id !== id));
    }, 1400);
  }, []);

  const handleShipTap = useCallback(
    (ship: Ship) => {
      if (lockedRef.current || phase !== 'play' || ship.sinking || ship.leaving) return;
      lockedRef.current = true;

      // Torpedo from the bow to just under the ship's bridge
      const tid = torpedoIdRef.current++;
      const target = { x: ship.x, y: ship.y - 2 };
      torpedoesRef.current = [
        ...torpedoesRef.current,
        { id: tid, startX: LAUNCH.x, startY: LAUNCH.y, x: LAUNCH.x, y: LAUNCH.y, targetX: target.x, targetY: target.y },
      ];
      setTorpedoes([...torpedoesRef.current]);
      const flightMs = (Math.hypot(target.x - LAUNCH.x, target.y - LAUNCH.y) / TORP_SPEED) * 1000;

      window.setTimeout(() => {
        torpedoesRef.current = torpedoesRef.current.filter((t) => t.id !== tid);
        setTorpedoes([...torpedoesRef.current]);

        // Resolve at the ship's position now
        const liveShip = shipsRef.current.find((s) => s.id === ship.id) ?? ship;
        const scale = laneScale(liveShip.y);
        recordAnswer(ship.isCorrect);

        if (ship.isCorrect) {
          setScore((v) => v + 1);
          spawnEffect('explosion', liveShip.x, liveShip.y - 6 * scale, scale);
          shipsRef.current = shipsRef.current.map((s) => (s.id === ship.id ? { ...s, sinking: true } : s));
          setShips([...shipsRef.current]);
          // The wreck sinks, then is removed
          window.setTimeout(() => {
            shipsRef.current = shipsRef.current.filter((s) => s.id !== ship.id);
            setShips([...shipsRef.current]);
          }, 1600);
          window.setTimeout(() => {
            if (qIndex + 1 >= questions.length) setPhase('done');
            else setQIndex((v) => v + 1);
          }, 900);
        } else {
          // Wrong ship: the torpedo misses and throws up a water column
          spawnEffect('splash', liveShip.x, liveShip.y, scale);
          setWrongPick(ship.label);
          if (wrongTimerRef.current) window.clearTimeout(wrongTimerRef.current);
          wrongTimerRef.current = window.setTimeout(() => setWrongPick(null), 2200);
          setHp((v) => {
            const next = v - 1;
            if (next <= 0) window.setTimeout(() => setPhase('done'), 600);
            return next;
          });
          window.setTimeout(() => {
            lockedRef.current = false;
          }, 300);
        }
      }, flightMs);
    },
    [phase, qIndex, questions.length, spawnEffect],
  );

  // Answers are saved one by one in handleShipTap; this only marks the lesson finished.
  useEffect(() => {
    if (phase !== 'done' || savedProgress) return;
    setTimeout(() => {
      setSavedProgress(true);
      const passed = score >= PASS_SCORE;
      void saveProgressDelta({
        total_moves_earned: score,
        unlocked_lessons: passed ? 3 : undefined,
        completed: passed,
      });
    }, 0);
  }, [phase, savedProgress, score]);

  if (phase === 'done') {
    const passed = score >= PASS_SCORE;
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <MazeHeader score={score} title="Past-Tense Verbs" backHref="/zones/pattaya" />
          <div className={styles.endPanel}>
            <div className={styles.endIcon} aria-hidden="true">
              {passed ? '🎖️' : '⚓'}
            </div>
            <h2 className={styles.endTitle}>{passed ? 'Mission Accomplished!' : 'Mission Failed'}</h2>
            <p className={styles.endText}>
              You sank {score} / {questions.length} enemy ships.
            </p>
            <p className={styles.endText}>
              {passed
                ? nextLesson !== undefined && `🔓 Lesson ${nextLesson} unlocked!`
                : `Sink at least ${PASS_SCORE} ships to pass.`}
            </p>
            <div className={styles.btnRow}>
              <button onClick={handlePlayAgain} className={styles.btn}>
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

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <MazeHeader score={score} title="Past-Tense Verbs" backHref="/zones/pattaya" />

        <div className={styles.hud}>
          <span className={styles.chip}>
            Q {qIndex + 1}/{questions.length}
          </span>
          <span className={styles.chip} title="Ships sunk">
            🚢 {score}/{PASS_SCORE}
          </span>
          <span className={styles.chip} title="Lives">
            {'❤️'.repeat(Math.max(0, hp))}
            {'🤍'.repeat(MAX_HP - Math.max(0, hp))}
          </span>
        </div>

        <div className={styles.arena}>
          {SEA_SCENERY}

          <div className={styles.questionPanel}>
            <p className={styles.questionText}>{currentQ?.q}</p>
            {thaiQ && thaiQ !== currentQ?.q && <p className={styles.questionThai}>{thaiQ}</p>}
            <p className={styles.wrongNote} aria-live="polite">
              {wrongPick ? `✗ “${wrongPick}” is not right. Try another ship!` : 'Tap the ship with the right answer'}
            </p>
          </div>

          {/* Ships, far lanes first so nearer ships are drawn on top */}
          {[...ships]
            .sort((a, b) => a.y - b.y)
            .map((s) => {
              const scale = laneScale(s.y);
              const classes = [
                styles.ship,
                s.sinking ? styles.shipSinking : '',
                s.leaving ? styles.shipLeaving : '',
                s.fadingIn ? styles.shipFadingIn : '',
              ].join(' ');
              return (
                <button
                  key={s.id}
                  type="button"
                  className={classes}
                  style={{ left: `${s.x}%`, top: `${s.y}%`, '--s': scale } as CSSProperties}
                  onClick={() => handleShipTap(s)}
                  disabled={s.sinking || s.leaving}
                  aria-label={`Ship: ${s.label}`}
                >
                  <span className={styles.shipLabel} style={{ borderColor: s.flagColor }}>
                    {s.label}
                  </span>
                  <ShipArt kind={s.kind} flagColor={s.flagColor} facing={s.vx < 0 ? -1 : 1} bobDelay={s.bobDelay} />
                </button>
              );
            })}

          {/* Torpedo wakes and heads */}
          <svg className={styles.torpedoLayer} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {torpedoes.map((t) => (
              <line
                key={t.id}
                x1={t.startX}
                y1={t.startY}
                x2={t.x}
                y2={t.y}
                className={styles.torpedoWake}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {torpedoes.map((t) => (
            <div key={t.id} className={styles.torpedo} style={{ left: `${t.x}%`, top: `${t.y}%` }} />
          ))}

          {effects.map((e) => (
            <div
              key={e.id}
              className={e.type === 'explosion' ? styles.blast : styles.splash}
              style={{ left: `${e.x}%`, top: `${e.y}%`, '--s': e.scale } as CSSProperties}
            >
              {e.type === 'explosion' ? (
                <>
                  <span className={styles.blastColumn} />
                  <span className={styles.blastSmoke} />
                  <span className={styles.blastFire} />
                  <span className={styles.blastFlash} />
                </>
              ) : (
                <>
                  <span className={styles.splashColumn} />
                  <span className={styles.splashRing} />
                </>
              )}
            </div>
          ))}

          {PLAYER_BOW}
        </div>
      </div>
    </div>
  );
}

function PastTenseVerbsContent() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <PastTenseBattle />
    </Suspense>
  );
}

export default function PastTenseVerbsPage() {
  return (
    <>
      <PastTenseVerbsContent />
      <GameStatsFooter game="pattaya" totalLessons={PATTAYA_LESSON_COUNT} />
    </>
  );
}
