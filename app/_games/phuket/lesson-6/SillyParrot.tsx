'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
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
import { PHUKET_LESSON_COUNT } from '@/app/_games/curriculum';
import shared from '../../the-golden-baht-casino/lesson-1/BeachTalk.module.css';
import Parrot, { type ParrotLook } from './Parrot';
import styles from './SillyParrot.module.css';
import {
  LEVELS,
  claim,
  makeRounds,
  negativeOf,
  negativeSentence,
  shuffle,
  stepsFor,
  type Item,
  type Step,
} from './negatives';

type Line = { en: string; th: string };
type Message = Line & { ok: boolean };

/** Where the parrot sits: a random place for every level played. `palette` picks Beach Talk's colours. */
const PLACES = [
  { palette: 'morning', title: 'Jungle Path', titleTh: 'ทางเดินในป่า', icon: '🌿' },
  { palette: 'sunset', title: 'Sunset Hill', titleTh: 'เนินเขายามเย็น', icon: '🌅' },
  { palette: 'pier', title: 'Island View', titleTh: 'จุดชมวิวเกาะ', icon: '🏝️' },
  { palette: 'night', title: 'Night Garden', titleTh: 'สวนยามค่ำ', icon: '🌙' },
  { palette: 'cafe', title: 'Palm Garden', titleTh: 'สวนปาล์ม', icon: '🌴' },
] as const;
const COLORS = [
  { body: '#2faa55', wing: '#1c7a3b', belly: '#c9ec7a' },
  { body: '#e2483d', wing: '#2a6fd0', belly: '#ffc04d' },
  { body: '#2f8fe0', wing: '#1b5ca8', belly: '#ffd84d' },
  { body: '#f3b52b', wing: '#3b9d5b', belly: '#fff0b0' },
  { body: '#9a5fd6', wing: '#6a37a3', belly: '#f0cdf6' },
];
const HATS: ParrotLook['hat'][] = ['none', 'captain', 'flower', 'glasses'];

type Place = (typeof PLACES)[number];
type Scene = { place: Place; parrot: ParrotLook };

function randomScene(previous?: Scene): Scene {
  return {
    place: shuffle(PLACES.filter((place) => place !== previous?.place))[0],
    parrot: {
      ...shuffle(COLORS.filter((color) => color.body !== previous?.parrot.body))[0],
      hat: shuffle(HATS)[0],
    },
  };
}

/** How long a right answer stays before the next round (two short sentences are read). */
const NEXT_ROUND_MS = 3200;
const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Line = { en: HINT_EN, th: HINT_TH };

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🪶', '🍌', '⭐', '🥭', '🌺'];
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

/** What to do now, in English and Thai. */
function promptFor(level: number, stepIndex: number): Line {
  if (LEVELS[level].kind === 'place') return { en: 'That is wrong! Where does “not” go?', th: 'ไม่ถูก! ต้องวาง not ตรงไหน' };
  if (stepIndex === 1) return { en: 'Now choose the verb.', th: 'ต่อไปเลือกคำกริยา' };
  return { en: 'That is wrong! Fix the sentence.', th: 'ไม่ถูก! ช่วยแก้ประโยคให้หน่อย' };
}

/** Why a choice was wrong. */
function explain(level: number, item: Item, stepIndex: number, choice: string): Line {
  if (LEVELS[level].kind === 'place' && item.kind === 'be') return { en: `Put “not” after “${item.be}”.`, th: `วาง not หลัง ${item.be}` };
  const answer = negativeOf(item);
  if (item.kind === 'be') {
    if (choice === 'don’t') return { en: `The parrot says “${item.be}” → ${answer}`, th: `ประโยคมี ${item.be} ต้องใช้ ${answer}` };
    return { en: `${item.subject} = ${item.who} → ${answer}`, th: `ใช้ ${answer} กับ ${item.who}` };
  }
  if (stepIndex === 1) return { en: `After ${answer}: ${item.verb}, not ${item.verbS}`, th: `หลัง ${answer} ใช้ ${item.verb} ไม่ใช่ ${item.verbS}` };
  if (choice === 'isn’t') return { en: `“${item.verb}” is a verb → ${answer}`, th: `${item.verb} เป็นคำกริยา ต้องใช้ ${answer}` };
  const same = item.subject.toLowerCase() === item.who.toLowerCase();
  return { en: `${same ? '' : `${item.subject} = `}${item.who} → ${answer}`, th: `ใช้ ${answer} กับ ${item.who}` };
}

function SillyParrotContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('negative-sentences');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [rounds, setRounds] = useState<Item[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [scene, setScene] = useState<Scene | null>(null);
  const [steps, setSteps] = useState<Step[]>([]);
  /** Which choice of the round is next (Fix It can have two). */
  const [stepIndex, setStepIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps on this choice; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  /** Any wrong tap in this round (Fix It can have two choices per round). */
  const [roundMissed, setRoundMissed] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [firstTry, setFirstTry] = useState(0);
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const timers = useRef<number[]>([]);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  function later(fn: () => void, ms: number): void {
    timers.current.push(window.setTimeout(fn, ms));
  }

  function clearTimers(): void {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  useEffect(() => {
    pingLessonOpen();
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      stopSpeaking();
    };
  }, []);

  function startRound(level: number, list: Item[], index: number): void {
    setRoundIndex(index);
    setSteps(stepsFor(level, list[index]));
    setStepIndex(0);
    setAnswered(false);
    setMisses(0);
    setRoundMissed(false);
    setWrongChoice(null);
    setMessage(null);
    speak(claim(list[index]));
  }

  function startLevel(index: number): void {
    clearTimers();
    setDrops(null);
    const list = makeRounds(index);
    setLevelIndex(index);
    setRounds(list);
    setScene((previous) => randomScene(previous ?? undefined));
    setLevelDone(false);
    setFirstTry(0);
    startRound(index, list, 0);
  }

  // Rounds are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      setProgressLoaded(true);
      startLevel(firstOpen === -1 ? 0 : firstOpen);
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startLevel only uses setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button may sit low: bring it into view.
  useEffect(() => {
    if (!levelDone) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [levelDone]);

  const item = rounds[roundIndex];
  const step = steps[stepIndex];
  if (!progressLoaded || !item || !step || !scene) return <LessonStateLoading error={loadError} />;

  const { place, parrot } = scene;
  const kind = LEVELS[levelIndex].kind;
  const isPlace = kind === 'place';
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !answered;

  function finishLevel(): void {
    setLevelDone(true);
    setDrops(makeDrops());
    later(() => setDrops(null), CELEBRATION_MS);
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function markRight(): void {
    recordAnswer(true);
    if (!roundMissed) setFirstTry((count) => count + 1);
    setAnswered(true);
    setWrongChoice(null);
    const short = !isPlace || item.kind !== 'be' ? '' : item.be === 'am' ? 'I am not = I’m not. ' : `${item.be} not = ${negativeOf(item)}. `;
    setMessage({ en: `${short}${item.truth}`, th: item.truthTh, ok: true });
    speak([negativeSentence(item, isPlace), item.truth]);
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startRound(levelIndex, rounds, roundIndex + 1);
    }, NEXT_ROUND_MS);
  }

  function markWrong(choice: string): void {
    if (!roundMissed) recordAnswer(false);
    setRoundMissed(true);
    setMisses((count) => count + 1);
    setWrongChoice(choice);
    setMessage({ ...explain(levelIndex, item, stepIndex, choice), ok: false });
    later(() => setWrongChoice(null), 500);
  }

  function choose(choice: string): void {
    if (answered || levelDone) return;
    if (choice !== step.answer) {
      markWrong(choice);
      return;
    }
    if (stepIndex === steps.length - 1) {
      markRight();
      return;
    }
    setStepIndex(stepIndex + 1);
    setMisses(0);
    setMessage(null);
    setWrongChoice(null);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  const status: Line = levelDone
    ? { en: `${firstTry} of ${rounds.length} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length}` }
    : hint
      ? HINT_LINE
      : message ?? promptFor(levelIndex, stepIndex);
  const statusTone = levelDone || (message?.ok && !hint) ? shared.statusOk : message && !hint ? shared.statusError : '';
  const roundsDone = roundIndex + (answered || levelDone ? 1 : 0);
  const choiceClass = (choice: string, base: string) =>
    [
      base,
      wrongChoice === choice ? shared.wiggle : '',
      hint && choice === step.answer ? hintStyles.shine : '',
    ].join(' ');
  const gap = (index: number) => (
    <button
      type="button"
      className={choiceClass(String(index), styles.gapButton)}
      aria-label={`Put not here: place ${index + 1}`}
      onClick={() => choose(String(index))}
    >
      ?
    </button>
  );

  return (
    <main className={shared.page} data-place={place.palette}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/phuket" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>Silly Parrot</h1>
        <span className={shared.lessonTag}>
          LEVEL {levelIndex + 1}/{LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}
      {drops && (
        <div className={shared.celebration} aria-hidden="true">
          <div className={shared.burst}>
            <p className={shared.burstText}>
              {lessonComplete ? 'The parrot is smart now!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'นกแก้วฉลาดแล้ว! ครบทุกด่าน!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={shared.workspace} aria-label="Silly parrot game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={shared.levels} aria-label={`Levels completed: ${finishedLevels.filter(Boolean).length} of ${LEVELS.length}`}>
          {LEVELS.map((item, index) => {
            const done = finishedLevels[index];
            const active = index === levelIndex;
            const label = (
              <>
                <span className={shared.levelNumber}>{done ? '✓' : index + 1}</span>
                <span className={shared.levelName}>
                  {item.title} <span lang="th">{item.titleTh}</span>
                </span>
              </>
            );
            return (
              <li
                key={item.title}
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

        <div className={shared.infoRow}>
          <span className={shared.placeSign}>
            <span aria-hidden="true">{place.icon}</span> {place.title} · <span lang="th">{place.titleTh}</span>
          </span>
          <span className={shared.pips} role="img" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((_, index) => (
              <span
                key={index}
                className={`${shared.pip} ${index < roundsDone ? shared.pipDone : ''} ${index === roundIndex && !levelDone ? shared.pipCurrent : ''}`}
              />
            ))}
          </span>
        </div>

        <div className={styles.scene}>
          <div className={styles.bubble}>
            <p className={styles.claim}>
              {answered ? `✅ ${negativeSentence(item, isPlace)}` : `❌ ${claim(item)}`}
            </p>
            <button
              type="button"
              className={styles.hear}
              aria-label="Hear it again · ฟังอีกครั้ง"
              onClick={() => speak(answered ? negativeSentence(item, isPlace) : claim(item))}
            >
              🔊
            </button>
          </div>
          <div className={styles.stage}>
            <div className={`${styles.parrot} ${answered ? styles.parrotRight : ''}`}>
              <Parrot key={`${roundIndex}-${answered}`} look={parrot} beakClass={levelDone ? undefined : styles.beak} />
            </div>
            <div className={styles.photo}>
              <span className={styles.photoEmoji} aria-hidden="true">
                {item.emoji}
              </span>
              <span className={styles.photoText}>
                The truth · <span lang="th">ความจริง</span>
              </span>
            </div>
          </div>
        </div>

        <div className={`${styles.card} ${answered ? styles.cardRight : ''}`}>
          <div className={styles.words}>
            <span>{item.subject}</span>
            {item.kind === 'be' && isPlace && (
              <>
                {!answered && gap(0)}
                <span>{item.be}</span>
                {answered ? <span className={styles.negative}>not</span> : gap(1)}
                <span>{item.rest}</span>
                {!answered && gap(2)}
              </>
            )}
            {!isPlace && (
              <>
                {answered || stepIndex > 0 ? (
                  <span className={styles.negative}>{negativeOf(item)}</span>
                ) : (
                  <span className={`${styles.gap} ${styles.gapNext}`}>?</span>
                )}
                {item.kind === 'do' &&
                  (steps.length === 1 || answered ? (
                    <span>{item.verb}</span>
                  ) : (
                    <span className={`${styles.gap} ${stepIndex === 1 ? styles.gapNext : ''}`}>?</span>
                  ))}
                {item.rest && <span>{item.rest}</span>}
              </>
            )}
          </div>
          <p className={styles.wordsTh} lang="th">
            {item.th}
          </p>
        </div>

        <p className={`${shared.status} ${statusTone}`} aria-live="polite">
          {status.en}
          <span lang="th">{status.th}</span>
        </p>

        {levelDone ? (
          lessonComplete ? (
            <Link
              ref={(node) => {
                nextRef.current = node;
              }}
              href="/zones/phuket"
              className={shared.nextButton}
            >
              All done! · กลับไปหน้าบทเรียน
            </Link>
          ) : (
            <div className={shared.doneRow}>
              <button className={shared.againButton} type="button" onClick={() => startLevel(levelIndex)}>
                ↻ Again · อีกครั้ง
              </button>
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
            </div>
          )
        ) : (
          !isPlace && (
              <div className={styles.choices} role="group" aria-label="Choose the word">
                {step.options.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={choiceClass(option, shared.choice)}
                    disabled={answered}
                    onClick={() => choose(option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
          )
        )}
      </section>
    </main>
  );
}

export default function SillyParrot() {
  return (
    <>
      <SillyParrotContent />
      <GameStatsFooter game="pattaya" totalLessons={PHUKET_LESSON_COUNT} />
    </>
  );
}
