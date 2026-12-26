'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { pingLessonOpen, recordAnswer, saveProgressDelta } from '@/app/_lib/client/progress';
import { PATTAYA_LESSON_COUNT } from '@/app/_games/curriculum';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { useNextLessonNumber } from '@/app/_games/starter/_components/UnlockToast';
import styles from './TankGame.module.css';
import MazeHeader from '../../maze/_components/MazeHeader';
import Quiz, { type VerbEntry, type QuizQuestion } from './Quiz';
import { VERBS } from './verbs';
import { FOREGROUND, RAIN, SCENERY, TANK_SVG } from './scenery';
import { groundPct, MIN_DIST, tankWidthPct } from './geometry';
import { newGameSetup, shuffle, VERBS_PER_GAME, type GameSetup } from './setup';


function makeDisractors(verb: VerbEntry, correct: string): string[] {
  const lowerCorrect = correct.toLowerCase();
  const pool: string[] = [];

  // The other form (past vs participle) is a strong, realistic distractor
  // when it differs from the correct answer.
  const otherForm = correct === verb.past ? verb.participle : verb.past;
  if (otherForm.toLowerCase() !== lowerCorrect) {
    pool.push(otherForm);
  }

  // Per-verb hand-crafted plausible wrong forms (regularized, alt vowels, etc.).
  if (verb.distractors) {
    for (const d of verb.distractors) {
      if (d.toLowerCase() !== lowerCorrect && !pool.includes(d)) {
        pool.push(d);
      }
    }
  }

  // Shuffle and take 3. If we somehow have fewer than 3 candidates, fall
  // back to past/participle forms from other verbs.
  const picked = shuffle(pool).slice(0, 3);
  if (picked.length < 3) {
    const fallback = VERBS.flatMap((v) => [v.past, v.participle]).filter(
      (w) =>
        w.toLowerCase() !== lowerCorrect &&
        !picked.some((p) => p.toLowerCase() === w.toLowerCase()),
    );
    for (const w of shuffle(fallback)) {
      if (picked.length >= 3) break;
      picked.push(w);
    }
  }
  return picked;
}

function makeQuestion(verb: VerbEntry, askPast = Math.random() < 0.5): QuizQuestion {
  const correct = askPast ? verb.past : verb.participle;
  const options = shuffle([correct, ...makeDisractors(verb, correct)]);
  return { verb, askPast, correctAnswer: correct, options };
}

function buildRound(verbs: VerbEntry[]): QuizQuestion[] {
  return shuffle(verbs).map((verb) => makeQuestion(verb));
}

const RETRY_AFTER = 2; // a missed verb is asked again after this many other questions

type Phase = 'battle' | 'done';

// One entry per tank: hits needed, its range in metres, and how many verbs must be
// right before it drives in. The last tank waits, so shooting matters to the end.
const TANKS = [
  { hits: 1, near: 800, far: 1200, afterVerbs: 0 },
  { hits: 2, near: 1000, far: 1500, afterVerbs: 4 },
  { hits: 2, near: 1200, far: 1800, afterVerbs: 8 },
];
const TANKS_TO_WIN = TANKS.length;
const STREAK_BONUS_EVERY = 3; // every Nth correct answer in a row grants a bonus shot
const BASE_TANK_SPEED = 2.5; // % of arena width per second
const SPEED_PER_KILL = 0.6;
const NEXT_TANK_MS = 1600; // the wreck burns alone for a moment first
const CORRECT_MS = 800;
const WRONG_MS = 2200; // long enough to read the right answer
const MAX_ROUNDS_SHOWN = 8;

// Ballistics constants
const MV = 600; // muzzle velocity m/s
const G = 9.81; // gravity m/s²
const DRAG = 0.08; // drag coefficient s⁻¹ (intentionally high for visible effect)

// ── Single source of truth for tank geometry ──
// X values are in % of arena WIDTH (matches tankX, mouseX).
// Y values are in % of arena HEIGHT (matches mouseY, shell sy, groundPct).
//
// The tank's SVG has aspect ratio 160:80 = 2:1, so rendered height in pixels
// = rendered width in pixels × 0.5. To convert that to % of arena HEIGHT we
// need the arena's aspect ratio (width/height). Pass it in via `arenaAspect`.
//
// Inside the SVG, the last 4/80 = 0.05 of height is empty space below the tracks,
// so the tracks (visual ground contact) sit at groundPct(dist), and the SVG's
// visual bottom edge sits trackGap% (in arena-height units) below that.
function getTankBounds(tankX: number, tankDist: number, arenaAspect: number) {
  const width = tankWidthPct(tankDist); // % of arena width
  // Convert visual height from %-of-arena-width → %-of-arena-height
  const height = width * 0.5 * arenaAspect;
  const trackGap = width * 0.025 * arenaAspect;
  const bottom = groundPct(tankDist) + trackGap; // bottom edge of tank div (%-of-height)
  const top = bottom - height;
  return {
    left: tankX - width / 2,
    right: tankX + width / 2,
    top,
    bottom,
    centerX: tankX,
    centerY: (top + bottom) / 2,
    width,
    height,
    trackGap,
  };
}

// Shell always fires flat — elevation compensation is done visually via the ruler marks.
// The user places the correct range mark on the target; the crosshair fires horizontally.
function aimAngle(): number {
  return 0;
}

type Shell = {
  id: number;
  // world-space launch state
  dist: number; // range to target in metres
  v0x: number; // horizontal speed m/s
  v0y: number; // vertical speed m/s (up = positive)
  t: number; // elapsed time seconds
  // screen-space start (for rendering)
  startXPct: number;
  startYPct: number;
  // current screen pos
  screenX: number;
  screenY: number;
  hit: boolean | null; // null = in flight
  opacity: number; // for fading out when flying on past the target
  fadingOverWall: boolean; // true when the shell missed high or wide and is fading away
};

type Wreck = { id: number; x: number; dist: number; dir: number };
type HitEffect = { id: number; x: number; y: number; size: number };
type ImpactFlash = { id: number; x: number; y: number; type: 'tank' | 'ground' };

// Scope range ladder: drop below the aim point (% of arena height) at each range.
const RANGE_MARKS: Array<{ dy: number; label?: string }> = [
  { dy: 6.26, label: '800' },
  { dy: 8.0 },
  { dy: 9.98, label: '1000' },
  { dy: 12.2 },
  { dy: 14.67, label: '1200' },
  { dy: 17.39 },
  { dy: 20.38, label: '1400' },
  { dy: 23.65 },
  { dy: 27.2, label: '1600' },
  { dy: 31.04 },
  { dy: 35.19, label: '1800' },
  { dy: 39.65 },
  { dy: 44.44, label: '2000' },
  { dy: 49.57 },
  { dy: 55.04, label: '2200' },
];

function IrregularVerbsGame() {
  const nextLesson = useNextLessonNumber();
  const [phase, setPhase] = useState<Phase>('battle');
  const [setup, setSetup] = useState<GameSetup | null>(null);

  const [round, setRound] = useState<QuizQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [asked, setAsked] = useState(0); // remounts the quiz for each question
  const [selected, setSelected] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [streak, setStreak] = useState(0);
  const [gotBonus, setGotBonus] = useState(false);
  const [totalCorrect, setTotalCorrect] = useState(0);
  const [totalWrong, setTotalWrong] = useState(0);
  const [missed, setMissed] = useState<VerbEntry[]>([]);
  const [shotsLeft, setShotsLeft] = useState(0);
  const [shotsFired, setShotsFired] = useState(0);
  // Verbs answered correctly at least once; all of them are needed to finish.
  const [mastered, setMastered] = useState<ReadonlySet<string>>(new Set());

  const [mouseX, setMouseX] = useState(50);
  const [mouseY, setMouseY] = useState(50);
  const mouseXRef = useRef(50);
  const mouseYRef = useRef(50);
  // A finger drags the sight from wherever it lands, so it never covers the tank.
  const dragRef = useRef<{ id: number; x: number; y: number; aimX: number; aimY: number } | null>(null);

  const [tankX, setTankX] = useState(20); // % across arena
  const [tankDir, setTankDir] = useState(1);
  const [tankDistDisplay, setTankDistDisplay] = useState(MIN_DIST);
  const tankDirRef = useRef(1);
  const tankXRef = useRef(20);
  const tankDistRef = useRef(MIN_DIST);
  const [kills, setKills] = useState(0);
  const killsRef = useRef(0);
  const [tankHp, setTankHp] = useState(TANKS[0].hits);
  const tankHpRef = useRef(TANKS[0].hits);
  // True while no tank is on the field (destroyed, next one not here yet).
  const [tankGone, setTankGone] = useState(true);
  const tankGoneRef = useRef(true);
  const [wrecks, setWrecks] = useState<Wreck[]>([]);

  const [shells, setShells] = useState<Shell[]>([]);
  const shellsRef = useRef<Shell[]>([]);
  const [hitEffects, setHitEffects] = useState<HitEffect[]>([]);
  const [impactFlashes, setImpactFlashes] = useState<ImpactFlash[]>([]);
  const [tankFlash, setTankFlash] = useState(false);
  const [firing, setFiring] = useState(false);
  const [muzzleSmoke, setMuzzleSmoke] = useState(false);
  const shellIdRef = useRef(0);
  const hitIdRef = useRef(0);
  const arenaRef = useRef<HTMLDivElement>(null);
  const animRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  // Arena size in pixels: the aspect ratio is needed for tank heights, and the
  // scope is drawn in pixels so its circle and numbers are not stretched.
  const [arenaSize, setArenaSize] = useState({ w: 760, h: 320 });
  const arenaAspectRef = useRef(760 / 320);

  useEffect(() => {
    const el = arenaRef.current;
    if (!el) return;
    const update = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        arenaAspectRef.current = rect.width / rect.height;
        setArenaSize({ w: rect.width, h: rect.height });
      }
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [phase]);

  useEffect(() => {
    pingLessonOpen();
  }, []);

  const spawnTank = useCallback((index: number) => {
    const { hits, near, far } = TANKS[index];
    tankDistRef.current = near + Math.random() * (far - near);
    tankXRef.current = 15 + Math.random() * 70;
    tankDirRef.current = Math.random() < 0.5 ? 1 : -1;
    tankHpRef.current = hits;
    tankGoneRef.current = false;
    setTankDistDisplay(tankDistRef.current);
    setTankX(tankXRef.current);
    setTankDir(tankDirRef.current);
    setTankHp(hits);
    setTankGone(false);
  }, []);

  const startGame = useCallback(() => {
    const next = newGameSetup();
    setSetup(next);
    setRound(buildRound(next.verbs));
    setQIndex(0);
    setAsked(0);
    setSelected(null);
    setFeedback(null);
    setStreak(0);
    setGotBonus(false);
    setTotalCorrect(0);
    setTotalWrong(0);
    setMissed([]);
    setShotsLeft(0);
    setShotsFired(0);
    setMastered(new Set());
    setMouseX(50);
    setMouseY(50);
    mouseXRef.current = 50;
    mouseYRef.current = 50;
    killsRef.current = 0;
    setKills(0);
    setWrecks([]);
    shellsRef.current = [];
    setShells([]);
    setHitEffects([]);
    setImpactFlashes([]);
    setTankFlash(false);
    setFiring(false);
    setMuzzleSmoke(false);
    spawnTank(0);
    setPhase('battle');
  }, [spawnTank]);

  // Start client-side only: the setup is random, so the server cannot render it.
  useEffect(() => {
    const id = window.setTimeout(startGame, 0);
    return () => window.clearTimeout(id);
  }, [startGame]);

  function handleAnswer(optionIndex: number) {
    if (selected !== null || !setup) return;
    const q = round[qIndex];
    const isCorrect = q.options[optionIndex] === q.correctAnswer;
    recordAnswer(isCorrect);
    setSelected(optionIndex);
    setFeedback(isCorrect ? 'correct' : 'wrong');
    let nextRound = round;
    if (isCorrect) {
      const nextStreak = streak + 1;
      const bonus = nextStreak % STREAK_BONUS_EVERY === 0;
      setStreak(nextStreak);
      setGotBonus(bonus);
      setTotalCorrect((v) => v + 1);
      setShotsLeft((v) => v + (bonus ? 2 : 1));
      setMastered((prev) => new Set([...prev, q.verb.base]));
    } else {
      // A missed verb comes back a little later (same form, new order).
      setStreak(0);
      setTotalWrong((v) => v + 1);
      setMissed((prev) => (prev.includes(q.verb) ? prev : [...prev, q.verb]));
      const at = Math.min(qIndex + 1 + RETRY_AFTER, round.length);
      nextRound = [...round.slice(0, at), makeQuestion(q.verb, q.askPast), ...round.slice(at)];
      setRound(nextRound);
    }

    window.setTimeout(() => {
      setSelected(null);
      setFeedback(null);
      setAsked((v) => v + 1);
      if (qIndex + 1 < nextRound.length) {
        setQIndex(qIndex + 1);
      } else {
        // All verbs done but a tank is left: ask them again, to earn more shots.
        setRound(buildRound(setup.verbs));
        setQIndex(0);
      }
    }, isCorrect ? CORRECT_MS : WRONG_MS);
  }

  // The next tank drives in once enough verbs are right.
  const nextTankReady = tankGone && kills > 0 && kills < TANKS_TO_WIN && mastered.size >= TANKS[kills].afterVerbs;
  useEffect(() => {
    if (!nextTankReady) return;
    const id = window.setTimeout(() => spawnTank(kills), NEXT_TANK_MS);
    return () => window.clearTimeout(id);
  }, [nextTankReady, kills, spawnTank]);

  // Finished: every tank destroyed and every verb of this game answered correctly.
  // Answers are saved one by one in handleAnswer; this only marks the lesson finished.
  const finished = phase === 'battle' && kills >= TANKS_TO_WIN && mastered.size >= VERBS_PER_GAME;
  useEffect(() => {
    if (!finished) return;
    const id = window.setTimeout(() => {
      setPhase('done');
      void saveProgressDelta({
        total_moves_earned: TANKS_TO_WIN,
        unlocked_lessons: 7,
        completed: true,
      });
    }, 2000);
    return () => window.clearTimeout(id);
  }, [finished]);

  function aimAt(x: number, y: number) {
    const mx = Math.max(1, Math.min(99, x));
    const my = Math.max(1, Math.min(99, y));
    mouseXRef.current = mx;
    mouseYRef.current = my;
    setMouseX(mx);
    setMouseY(my);
  }

  // Mouse: the sight follows the pointer and a click fires.
  // Finger: dragging moves the sight, the FIRE button fires.
  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'mouse') {
      if (e.button === 0) fireShot();
      return;
    }
    if (dragRef.current) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      aimX: mouseXRef.current,
      aimY: mouseYRef.current,
    };
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    if (e.pointerType === 'mouse') {
      aimAt(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100);
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    aimAt(
      drag.aimX + ((e.clientX - drag.x) / rect.width) * 100,
      drag.aimY + ((e.clientY - drag.y) / rect.height) * 100,
    );
  }

  function handlePointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (dragRef.current?.id === e.pointerId) dragRef.current = null;
  }

  // Main animation loop: moves tank + advances shells
  useEffect(() => {
    if (phase !== 'battle') return;

    function tick(time: number) {
      if (lastTimeRef.current === null) lastTimeRef.current = time;
      const dt = Math.min(time - lastTimeRef.current, 100) / 1000; // seconds
      lastTimeRef.current = time;

      // ── Move tank ──
      const speed = BASE_TANK_SPEED + SPEED_PER_KILL * killsRef.current;
      let nx = tankXRef.current + speed * dt * tankDirRef.current;
      let dir = tankDirRef.current;
      if (nx > 90) {
        nx = 90;
        dir = -1;
      }
      if (nx < 10) {
        nx = 10;
        dir = 1;
      }
      tankXRef.current = nx;
      tankDirRef.current = dir;
      setTankX(nx);
      setTankDir(dir);

      // ── Advance shells ──
      const nextShells = shellsRef.current
        .map((s): Shell => {
          if (s.hit !== null) return s; // already resolved
          const t2 = s.t + dt;

          // ── World-space ballistics with drag ──
          // Horizontal: v_x(t) = v0x·e^(-k·t)  →  x(t) = v0x/k · (1 - e^(-k·t))
          const ekt = Math.exp(-DRAG * t2);
          const worldX = (s.v0x / DRAG) * (1 - ekt);

          // ── Screen X: shell travels straight — no horizontal drift on screen ──
          const sx = s.startXPct;

          // ── Screen Y: always falls downward from aim point ──
          // Treat v0y=0 for screen: shell starts at crosshair and only drops due to gravity+drag.
          // y(t) = (g/k)/k · (1 - e^(-k·t)) - g·t/k  [with v0y=0, simplifies to pure drop]
          const M_PER_PCT = 1.5; // 1% screen height = 1.5 m — exaggerated for clear visibility
          const gravDrop = (G / DRAG / DRAG) * (1 - ekt) - (G * t2) / DRAG; // always negative (downward)
          const sy = s.startYPct + -gravDrop / M_PER_PCT; // -gravDrop is positive → increases Y → falls down

          // Missed high or wide: keeps falling and fades out (never judged again)
          if (s.fadingOverWall) {
            const newOpacity = Math.max(0, s.opacity - dt * 1.5); // fade over ~0.67 seconds
            if (newOpacity <= 0) {
              // Shell fully faded, mark as resolved (hit=false means missed)
              return {
                ...s,
                t: t2,
                screenX: sx,
                screenY: sy,
                hit: false,
                opacity: 0,
                fadingOverWall: true,
              };
            }
            return {
              ...s,
              t: t2,
              screenX: sx,
              screenY: sy,
              opacity: newOpacity,
            };
          }
          // Impact detection: shell reached or passed the target distance
          if (worldX >= s.dist) {
            // ── Use getTankBounds as single source of truth ──
            // Both bounds and sy are in % from TOP of arena (0=top, 100=bottom).
            // Judged against where the tank is NOW (it kept moving while the
            // shell flew), so a moving tank has to be led.
            const bounds = getTankBounds(
              tankXRef.current,
              tankDistRef.current,
              arenaAspectRef.current,
            );
            const lateralMissPct = Math.abs(tankXRef.current - s.startXPct);
            const isHit =
              !tankGoneRef.current &&
              sy >= bounds.top &&
              sy <= bounds.bottom &&
              lateralMissPct < bounds.width / 2;


            const spawnFlash = (
              x: number,
              y: number,
              type: ImpactFlash['type'],
            ) => {
              const fid = hitIdRef.current++;
              setImpactFlashes((prev) => [...prev, { id: fid, x, y, type }]);
              window.setTimeout(
                () =>
                  setImpactFlashes((prev) => prev.filter((f) => f.id !== fid)),
                900,
              );
            };

            if (isHit) {
              tankHpRef.current -= 1;
              setTankHp(tankHpRef.current);
              const destroyed = tankHpRef.current <= 0;
              if (destroyed) {
                // The tank stays as a burning wreck; the next one comes later.
                killsRef.current += 1;
                setKills(killsRef.current);
                tankGoneRef.current = true;
                setTankGone(true);
                const wreck: Wreck = {
                  id: killsRef.current,
                  x: tankXRef.current,
                  dist: tankDistRef.current,
                  dir: tankDirRef.current,
                };
                setWrecks((prev) => [...prev, wreck]);
              }
              const hid = hitIdRef.current++;
              setHitEffects((prev) => [
                ...prev,
                { id: hid, x: tankXRef.current, y: bounds.centerY, size: bounds.width * (destroyed ? 2.2 : 0.9) },
              ]);
              window.setTimeout(
                () => setHitEffects((prev) => prev.filter((h) => h.id !== hid)),
                1500,
              );
              // Tank hit flashes at shell's screen position (which landed on the tank)
              spawnFlash(sx, sy, 'tank');
              setTankFlash(true);
              window.setTimeout(() => setTankFlash(false), 400);
              return {
                ...s,
                t: t2,
                screenX: sx,
                screenY: sy,
                hit: isHit,
                opacity: 1,
                fadingOverWall: false,
              };
            }
            // Missed. Short (below the tank's tracks): it hits the ground and kicks up
            // dust, which shows the player they aimed too low. High or wide: it flies
            // on and fades into the distance.
            if (sy > bounds.bottom - bounds.trackGap) {
              spawnFlash(sx, Math.min(sy, 99), 'ground');
              return { ...s, t: t2, screenX: sx, screenY: sy, hit: false, opacity: 0, fadingOverWall: false };
            }
            return {
              ...s,
              t: t2,
              screenX: sx,
              screenY: sy,
              opacity: 1,
              fadingOverWall: true,
            };
          }

          return { ...s, t: t2, screenX: sx, screenY: sy };
        })
        .filter(
          (s) =>
            s.hit === null || (s.hit !== null && s.t < s.dist / s.v0x + 0.5),
        );

      shellsRef.current = nextShells;
      setShells([...nextShells]);

      animRef.current = requestAnimationFrame(tick);
    }

    animRef.current = requestAnimationFrame(tick);
    return () => {
      if (animRef.current) cancelAnimationFrame(animRef.current);
      lastTimeRef.current = null;
    };
  }, [phase]);

  function fireShot() {
    // No tank on the field: keep the shots for the next one.
    if (shotsLeft <= 0 || tankGoneRef.current) return;

    const my = mouseYRef.current;

    // Elevation angle from aim position
    const theta = aimAngle();
    const v0x = MV * Math.cos(theta);
    const v0y = MV * Math.sin(theta);

    const dist = tankDistRef.current;
    const id = shellIdRef.current++;

    const mx = mouseXRef.current;

    const newShell: Shell = {
      id,
      dist,
      v0x,
      v0y,
      t: 0,
      startXPct: mx, // fired from crosshair X
      startYPct: my, // fired from crosshair Y
      screenX: mx,
      screenY: my,
      hit: null,
      opacity: 1,
      fadingOverWall: false,
    };

    shellsRef.current = [...shellsRef.current, newShell];
    setShells([...shellsRef.current]);

    // Muzzle blast effects
    setFiring(true);
    setMuzzleSmoke(true);
    window.setTimeout(() => setFiring(false), 120);
    window.setTimeout(() => setMuzzleSmoke(false), 600);

    setShotsLeft((v) => v - 1);
    setShotsFired((v) => v + 1);

    // Auto-clean shell after it resolves (flight time + buffer)
    const flightMs = (dist / v0x) * 1000 + 600;
    window.setTimeout(() => {
      shellsRef.current = shellsRef.current.filter((s) => s.id !== id);
      setShells([...shellsRef.current]);
    }, flightMs);

  }

  if (phase === 'battle') {
    const q = round[qIndex];
    const verbsToNextTank = kills < TANKS_TO_WIN ? TANKS[kills].afterVerbs - mastered.size : 0;
    const verbsLeft = VERBS_PER_GAME - mastered.size;
    let tip: { en: string; th: string } | null = null;
    if (kills >= TANKS_TO_WIN) {
      if (verbsLeft > 0) tip = { en: `All tanks destroyed! Verbs left: ${verbsLeft}`, th: `ทำลายรถถังครบแล้ว เหลืออีก ${verbsLeft} คำ` };
    } else if (tankGone && kills > 0) {
      tip =
        verbsToNextTank > 0
          ? { en: `Next tank after ${verbsToNextTank} more right`, th: `ตอบถูกอีก ${verbsToNextTank} ข้อ รถถังคันต่อไปจะมา` }
          : { en: 'The next tank is coming!', th: 'รถถังคันต่อไปกำลังมา!' };
    } else if (shotsLeft === 0) {
      tip =
        totalCorrect === 0
          ? { en: `Destroy ${TANKS_TO_WIN} tanks. Right answer = 1 shot`, th: `ทำลายรถถัง ${TANKS_TO_WIN} คัน ตอบถูกได้กระสุน 1 นัด` }
          : { en: 'Answer to get more shots', th: 'ตอบให้ถูกเพื่อรับกระสุนเพิ่ม' };
    } else if (shotsFired < 2) {
      tip = { en: 'Drag to aim, then press FIRE', th: 'ลากเพื่อเล็ง แล้วกดปุ่มยิง (FIRE)' };
    }
    const canFire = shotsLeft > 0 && !tankGone;
    // Furthest first, so nearer tanks and wrecks are drawn in front.
    const vehicles = [
      ...wrecks.map((w) => ({ ...w, key: `wreck-${w.id}`, wreck: true })),
      ...(tankGone ? [] : [{ key: `tank-${kills}`, x: tankX, dist: tankDistDisplay, dir: tankDir, wreck: false }]),
    ].sort((a, b) => b.dist - a.dist);
    // Aim point and range-ladder offsets in pixels (the scope is drawn in pixels)
    const aimX = (mouseX / 100) * arenaSize.w;
    const aimY = (mouseY / 100) * arenaSize.h;
    const ry = (pct: number) => (pct / 100) * arenaSize.h;
    // Range numbers shrink on small screens so 800 and 1000 don't overlap
    const labelPx = Math.max(7.5, Math.min(11, arenaSize.h / 30));
    return (
      <div className={styles.page}>
        <div className={styles.container}>
          <MazeHeader score={0} title="Irregular Verbs" backHref="/zones/pattaya" />

          <div className={styles.scoreBar}>
            <span className={`${styles.scoreChip} ${shotsLeft > 0 ? styles.shotsReady : ''}`} title="Shots">
              🎯 {shotsLeft}
            </span>
            <span className={`${styles.scoreChip} ${kills >= TANKS_TO_WIN ? styles.shotsReady : ''}`} title="Tanks destroyed">
              💥 {kills}/{TANKS_TO_WIN}
            </span>
            <span className={`${styles.scoreChip} ${verbsLeft <= 0 ? styles.shotsReady : ''}`} title="Verbs answered correctly">
              📖 {mastered.size}/{VERBS_PER_GAME}
            </span>
          </div>

          <div className={styles.arenaWrap}>
            <div
              ref={arenaRef}
              className={styles.arena}
              data-scene={setup?.scene}
              style={setup?.paint}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerEnd}
              onPointerCancel={handlePointerEnd}
            >
              {setup && SCENERY}

              {vehicles.map((v) => (
                <div
                  key={v.key}
                  className={`${styles.tank}${v.wreck ? ` ${styles.wreck}` : ''}`}
                  style={{
                    // width% is relative to arena WIDTH but bottom% to arena HEIGHT. Using
                    // `left` + `bottom` lets the SVG size itself from the width (160×80),
                    // so the tracks sit exactly on the ground line at any arena size.
                    left: `${v.x}%`,
                    bottom: `${100 - groundPct(v.dist) - tankWidthPct(v.dist) * 0.025 * (arenaSize.w / arenaSize.h)}%`,
                    width: `${tankWidthPct(v.dist)}%`,
                  }}
                >
                  <div className={styles.tankBody} style={{ transform: `scaleX(${v.dir})` }}>
                    {TANK_SVG}
                    {!v.wreck && <span className={styles.dust} />}
                  </div>
                  {(v.wreck || tankHp < TANKS[kills]?.hits) && (
                    <span className={styles.smoke} data-heavy={v.wreck}>
                      <i />
                      <i />
                      <i />
                    </span>
                  )}
                  {v.wreck ? (
                    <span className={styles.flames}>
                      <i />
                      <i />
                      <i />
                    </span>
                  ) : (
                    <span className={styles.armour}>
                      {Array.from({ length: TANKS[kills]?.hits ?? 0 }, (_, i) => (
                        <i key={i} data-full={i < tankHp} />
                      ))}
                    </span>
                  )}
                </div>
              ))}

              {setup && FOREGROUND}
              {setup?.scene === 'rain' && RAIN}

              {hitEffects.map((h) => (
                <div
                  key={h.id}
                  className={styles.blast}
                  style={{ left: `${h.x}%`, top: `${h.y}%`, width: `${h.size}%` }}
                >
                  <span className={styles.blastSmoke} />
                  <span className={styles.blastFire} />
                  <span className={styles.blastFlash} />
                  {[15, 75, 135, 195, 255, 315].map((angle) => (
                    <span
                      key={angle}
                      className={styles.blastDebris}
                      style={{ '--angle': `${angle}deg` } as CSSProperties}
                    />
                  ))}
                </div>
              ))}

              {shells.map(
                (s) =>
                  s.hit === null && (
                    <div
                      key={s.id}
                      className={styles.shellDot}
                      style={{
                        left: `${s.screenX}%`,
                        top: `${s.screenY}%`,
                        opacity: s.opacity,
                      }}
                    />
                  ),
              )}

              {/* Tank hit screen flash */}
              {tankFlash && <div className={styles.tankHitFlash} />}

              {/* Impact flash effects */}
              {impactFlashes.map((f) => (
                <div
                  key={f.id}
                  className={styles.impactFlash}
                  data-type={f.type}
                  style={{ left: `${f.x}%`, top: `${f.y}%` }}
                />
              ))}

              {/* Muzzle smoke puff */}
              {muzzleSmoke && (
                <div
                  className={styles.muzzleSmoke}
                  style={{
                    left: `${mouseX}%`,
                    top: `${mouseY}%`,
                  }}
                />
              )}

              {/* Gunner's sight: dark round vignette, crosshair and range ladder.
                  Drawn in pixels (viewBox = arena size) so nothing is stretched. */}
              <svg
                className={`${styles.scope}${firing ? ` ${styles.scopeKick}` : ''}`}
                viewBox={`0 0 ${arenaSize.w} ${arenaSize.h}`}
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <radialGradient
                    id="scopeVignette"
                    cx={aimX}
                    cy={aimY}
                    r={arenaSize.h * 1.05}
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0%" stopColor="#000" stopOpacity="0" />
                    <stop offset="62%" stopColor="#000" stopOpacity="0" />
                    <stop offset="80%" stopColor="#000" stopOpacity="0.35" />
                    <stop offset="100%" stopColor="#000" stopOpacity="0.72" />
                  </radialGradient>
                </defs>
                <rect width={arenaSize.w} height={arenaSize.h} fill="url(#scopeVignette)" />

                <g className={styles.reticle}>
                  {/* Crosshair: heavy posts from the edges, thin lines near the centre */}
                  <line x1="0" y1={aimY} x2={aimX - 60} y2={aimY} strokeWidth="3" />
                  <line x1={aimX + 60} y1={aimY} x2={arenaSize.w} y2={aimY} strokeWidth="3" />
                  <line x1={aimX - 60} y1={aimY} x2={aimX + 60} y2={aimY} strokeWidth="1.2" />
                  <line x1={aimX} y1="0" x2={aimX} y2={aimY - 40} strokeWidth="2.4" />
                  <line x1={aimX} y1={aimY - 40} x2={aimX} y2={arenaSize.h} strokeWidth="1" />

                  {/*
                    Range ladder, calibrated to the ballistics (MV 600 m/s, drag 0.08 s⁻¹,
                    1% of arena height = 1.5 m): each mark shows how far a flat shot drops
                    at that range, so put the target's range mark on the target.
                  */}
                  {RANGE_MARKS.map(({ dy, label }) => (
                    <g key={dy}>
                      <line x1={aimX - 8} y1={aimY + ry(dy)} x2={aimX + 8} y2={aimY + ry(dy)} strokeWidth={label ? 1.4 : 1} />
                      <line
                        x1={aimX + 14}
                        y1={aimY + ry(dy)}
                        x2={aimX + (label ? 34 : 26)}
                        y2={aimY + ry(dy)}
                        strokeWidth={label ? 1.4 : 1}
                      />
                      {label && (
                        <text
                          x={aimX + 38}
                          y={aimY + ry(dy) + labelPx * 0.36}
                          className={styles.rangeLabel}
                          style={{ fontSize: labelPx }}
                        >
                          {label}
                        </text>
                      )}
                    </g>
                  ))}
                </g>
              </svg>

              <div className={styles.shotCounter} aria-label={`${shotsLeft} shots`}>
                {Array.from({ length: Math.min(shotsLeft, MAX_ROUNDS_SHOWN) }, (_, i) => (
                  <span key={i} className={styles.shotRound} />
                ))}
                {shotsLeft > MAX_ROUNDS_SHOWN && (
                  <span className={styles.reloadNote}>+{shotsLeft - MAX_ROUNDS_SHOWN}</span>
                )}
              </div>

              {tip && (
                <p className={styles.tip} role="status">
                  {tip.en}
                  <span lang="th">{tip.th}</span>
                </p>
              )}
            </div>

            {/* Fires on press, not on click: while one finger is still dragging the
                sight, a second finger's tap does not produce a click event. */}
            <button
              type="button"
              className={styles.fireButton}
              disabled={!canFire}
              onPointerDown={(e) => {
                if (e.button === 0) fireShot();
              }}
              onClick={(e) => {
                if (e.detail === 0) fireShot(); // keyboard
              }}
            >
              FIRE
              <span lang="th">ยิง</span>
            </button>
          </div>

          {q ? (
            <Quiz
              key={asked}
              question={q}
              selected={selected}
              feedback={feedback}
              gotBonus={gotBonus}
              verbs={setup?.verbs ?? VERBS}
              onAnswer={handleAnswer}
            />
          ) : (
            <div className={styles.panel}>
              <p className={styles.prompt}>Loading quiz…</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <div className={styles.doneCard}>
          <h1 className={styles.doneTitle}>Well done! 🎖️</h1>
          <p className={styles.doneStat}>
            Tanks destroyed <span lang="th">(รถถังที่ทำลาย)</span>: <strong>{kills}</strong>
          </p>
          <p className={styles.doneStat}>
            Right <span lang="th">(ถูก)</span>: <strong>{totalCorrect}</strong> · Wrong{' '}
            <span lang="th">(ผิด)</span>: <strong>{totalWrong}</strong>
          </p>
          <p className={styles.doneStat}>
            Shots fired <span lang="th">(ยิงไป)</span>: <strong>{shotsFired}</strong>
          </p>
          {missed.length > 0 && (
            <div className={styles.review}>
              <p className={styles.reviewTitle}>
                Look again <span lang="th">(ทบทวนคำที่ตอบผิด)</span>
              </p>
              {missed.map((v) => (
                <p key={v.base}>
                  {v.base} → {v.past} → {v.participle} <span lang="th">({v.thai})</span>
                </p>
              ))}
            </div>
          )}
          {nextLesson !== undefined && (
            <p className={styles.doneUnlock}>🔓 Lesson {nextLesson} unlocked!</p>
          )}
          <div className={styles.doneActions}>
            <Link href="/zones/pattaya" className={styles.doneLink}>
              ← Back to map
            </Link>
            <button
              className={styles.doneRetry}
              onClick={startGame}
            >
              Play again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function IrregularVerbsPage() {
  return (
    <>
      <IrregularVerbsGame />
      <GameStatsFooter game="pattaya" totalLessons={PATTAYA_LESSON_COUNT} />
    </>
  );
}
