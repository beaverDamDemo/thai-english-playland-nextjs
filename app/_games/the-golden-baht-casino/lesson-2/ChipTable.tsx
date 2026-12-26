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
import { speak } from '@/app/_lib/client/speech';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { CASINO_LESSON_COUNT } from '@/app/_games/curriculum';
import styles from './ChipTable.module.css';
import {
  CARDS_PER_LEVEL,
  CHIP_WORDS,
  FORMS,
  LEVELS,
  dealHand,
  formText,
  fullSentence,
  type BeCard,
  type BeForm,
} from './be';

type Message = { text: string; ok: boolean };

/** The rooms of the Golden Baht: each level is dealt in a random one. */
const ROOMS = [
  { id: 'hall', title: 'Golden Hall', titleTh: 'ห้องโถงทอง', icon: '🏛️', decor: ['✨', '🪙', '✨'] },
  { id: 'lantern', title: 'Lantern Room', titleTh: 'ห้องโคมแดง', icon: '🏮', decor: ['🏮', '🏮', '🎐'] },
  { id: 'river', title: 'River Boat', titleTh: 'เรือริมแม่น้ำ', icon: '🛳️', decor: ['🌊', '⛵', '🌙'] },
  { id: 'rooftop', title: 'Rooftop Lounge', titleTh: 'เลานจ์บนดาดฟ้า', icon: '🌃', decor: ['⭐', '🌆', '✨'] },
] as const;
const DEALERS = ['🤵', '🤵‍♀️', '🧑‍💼', '👩‍💼', '👨‍💼'] as const;

type Room = (typeof ROOMS)[number];
type Look = { room: Room; dealer: (typeof DEALERS)[number] };

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices = items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

function randomLook(previous?: Look): Look {
  return { room: pick(ROOMS, previous?.room), dealer: pick(DEALERS, previous?.dealer) };
}

/** How long a right answer stays before the next card is dealt. */
const NEXT_CARD_MS = 1700;
const CELEBRATION_MS = 3200;

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🪙', '💰', '🪙', '✨', '🎰'];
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

/** Why a chip was wrong, in English and Thai: "The cat" = it → is. */
function explain(entry: BeCard): string {
  const subject = entry.before;
  const pronoun = entry.who;
  const rule = `${pronoun} → ${entry.answer}`;
  const thai = `ใช้ ${entry.answer} กับ ${pronoun}`;
  if (subject && subject.toLowerCase() !== pronoun.toLowerCase()) {
    return `"${subject}" = ${pronoun} → ${entry.answer} · ${thai}`;
  }
  return `${rule} · ${thai}`;
}

/** The sentence read out with a pause where the gap is. */
function gapSentence(entry: BeCard): string {
  return [entry.before, '...', entry.after].filter(Boolean).join(' ');
}

function ChipTableContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('be-present');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [hand, setHand] = useState<BeCard[]>([]);
  const [cardIndex, setCardIndex] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps on this card; after two, the right chip shines. */
  const [misses, setMisses] = useState(0);
  const [wrongChip, setWrongChip] = useState<BeForm | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  /** Cards right on the first tap in this level. */
  const [firstTry, setFirstTry] = useState(0);
  const [look, setLook] = useState<Look>({ room: ROOMS[0], dealer: DEALERS[0] });
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const timers = useRef<number[]>([]);
  const celebrationTimer = useRef<number | undefined>(undefined);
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
      window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  function dealCard(entry: BeCard | undefined, index: number): void {
    setCardIndex(index);
    setAnswered(false);
    setMisses(0);
    setWrongChip(null);
    setMessage(null);
    if (entry) speak(gapSentence(entry));
  }

  function startLevel(index: number): void {
    clearTimers();
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
    const dealt = dealHand(index);
    setLevelIndex(index);
    setHand(dealt);
    setLevelDone(false);
    setFirstTry(0);
    setLook((previous) => randomLook(previous));
    dealCard(dealt[0], 0);
  }

  // Hands are random, so they are dealt in the browser once progress has loaded.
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
    const timeoutId = window.setTimeout(() => setMessage(null), 3200);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button may sit low: bring it into view.
  useEffect(() => {
    if (!levelDone) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [levelDone]);

  const entry = hand[cardIndex];
  const lessonComplete = levelDone && finishedLevels.every(Boolean);

  function finishLevel(): void {
    setLevelDone(true);
    setDrops(makeDrops());
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function placeChip(form: BeForm): void {
    if (!entry || answered || levelDone) return;
    if (form === entry.answer) {
      recordAnswer(true);
      if (misses === 0) setFirstTry((count) => count + 1);
      setAnswered(true);
      setWrongChip(null);
      setMessage({ text: `${fullSentence(entry)} · ${entry.th}`, ok: true });
      speak(fullSentence(entry));
      const isLast = cardIndex === hand.length - 1;
      later(() => {
        if (isLast) finishLevel();
        else dealCard(hand[cardIndex + 1], cardIndex + 1);
      }, NEXT_CARD_MS);
      return;
    }
    if (misses === 0) recordAnswer(false);
    setMisses((count) => count + 1);
    setWrongChip(form);
    setMessage({ text: explain(entry), ok: false });
    later(() => setWrongChip(null), 500);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  if (!progressLoaded || !entry) return <LessonStateLoading error={loadError} />;

  const hint = showsHint(misses) && !answered;
  const status = levelDone
    ? `${firstTry} of ${hand.length} right on the first try! · ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${hand.length}`
    : hint
      ? HINT_TEXT
      : message
        ? message.text
        : 'Tap the chip that fits. · แตะชิปที่ถูกต้อง';
  const completedLevels = finishedLevels.filter(Boolean).length;
  const chipsWon = cardIndex + (answered || levelDone ? 1 : 0);

  return (
    <main className={styles.page} data-room={look.room.id}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/the-golden-baht-casino" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Chip Table</h1>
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
              {lessonComplete ? 'Jackpot! All done!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'แจ็คพอต! ครบทุกด่าน!' : 'ผ่านด่านแล้ว!'}</span>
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

      <div className={styles.decor} aria-hidden="true">
        {look.room.decor.map((item, index) => (
          <span key={`${look.room.id}-${index}`} className={styles.decorItem} data-spot={index}>
            {item}
          </span>
        ))}
      </div>

      <section className={styles.workspace} aria-label="Chip table game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={styles.levels} aria-label={`Levels completed: ${completedLevels} of ${LEVELS.length}`}>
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

        <div className={styles.infoRow}>
          <span key={`room-${look.room.id}-${levelIndex}`} className={styles.roomSign}>
            <span aria-hidden="true">{look.room.icon}</span> {look.room.title} ·{' '}
            <span lang="th">{look.room.titleTh}</span>
          </span>
          <span className={styles.pips} role="img" aria-label={`Card ${Math.min(cardIndex + 1, CARDS_PER_LEVEL)} of ${hand.length}`}>
            {hand.map((_, index) => (
              <span
                key={index}
                className={`${styles.pip} ${index < chipsWon ? styles.pipDone : ''} ${index === cardIndex && !levelDone ? styles.pipCurrent : ''}`}
              />
            ))}
          </span>
        </div>

        <div className={styles.table}>
          <span className={styles.dealer} aria-hidden="true">
            {look.dealer}
          </span>
          <div
            key={`card-${levelIndex}-${cardIndex}-${hand.length}`}
            className={`${styles.card} ${answered ? styles.cardRight : ''}`}
          >
            <span className={styles.cardEmoji} aria-hidden="true">
              {entry.emoji}
            </span>
            <p className={styles.sentence}>
              {entry.before && <span>{entry.before} </span>}
              <span
                className={`${styles.gap} ${answered ? styles.gapFilled : ''}`}
                data-form={answered ? entry.answer : undefined}
              >
                {answered ? formText(entry.answer, entry) : '?'}
              </span>
              <span> {entry.after}</span>
            </p>
            <p className={styles.sentenceThai} lang="th">
              {entry.th}
            </p>
          </div>
          <span className={styles.stack} aria-label={`Chips won: ${chipsWon}`} role="img">
            {Array.from({ length: chipsWon }, (_, index) => (
              <span key={index} className={styles.stackChip} style={{ '--i': index } as CSSProperties} />
            ))}
          </span>
        </div>

        <p
          className={`${styles.status} ${message && !message.ok && !hint ? styles.statusError : ''} ${(message?.ok && !hint) || levelDone ? styles.statusOk : ''}`}
          aria-live="polite"
        >
          {status}
        </p>

        {levelDone ? (
          lessonComplete ? (
            <Link
              ref={(node) => {
                nextRef.current = node;
              }}
              href="/zones/the-golden-baht-casino"
              className={styles.nextButton}
            >
              All done! · กลับไปหน้าบทเรียน
            </Link>
          ) : (
            <div className={styles.doneRow}>
              <button className={styles.againButton} type="button" onClick={() => startLevel(levelIndex)}>
                ↻ Again · อีกครั้ง
              </button>
              <button
                ref={(node) => {
                  nextRef.current = node;
                }}
                className={styles.nextButton}
                type="button"
                onClick={nextLevel}
              >
                Next level · ด่านต่อไป →
              </button>
            </div>
          )
        ) : (
          <>
            <div className={styles.chips} role="group" aria-label="Chips">
              {FORMS.map((form) => (
                <button
                  key={form}
                  type="button"
                  className={[
                    styles.chip,
                    wrongChip === form ? styles.chipWrong : '',
                    hint && form === entry.answer ? hintStyles.shine : '',
                  ].join(' ')}
                  data-form={form}
                  disabled={answered}
                  aria-label={`${form} (${CHIP_WORDS[form]})`}
                  onClick={() => placeChip(form)}
                >
                  <span className={styles.chipFace}>
                    <span className={styles.chipWord}>{form}</span>
                    <span className={styles.chipWho}>{CHIP_WORDS[form]}</span>
                  </span>
                </button>
              ))}
            </div>
            <button className={styles.hearButton} type="button" onClick={() => speak(gapSentence(entry))}>
              🔊 Hear it again · ฟังอีกครั้ง
            </button>
          </>
        )}
      </section>
    </main>
  );
}

export default function ChipTable() {
  return (
    <>
      <ChipTableContent />
      <GameStatsFooter game="casino" totalLessons={CASINO_LESSON_COUNT} />
    </>
  );
}
