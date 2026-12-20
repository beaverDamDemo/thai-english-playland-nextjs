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
import { CHIANG_MAI_LESSON_COUNT } from '@/app/_games/curriculum';
import styles from './OppositesMemory.module.css';
import {
  BOARDS_PER_LEVEL,
  LEVELS,
  isPair,
  makeBoards,
  wordOf,
  type Board,
  type Card,
} from './opposites';

type Message = { text: string; ok: boolean };

/** Chiang Mai things on the back of the cards, and the cloth the cards lie on. */
const BACKS = ['umbrella', 'elephant', 'lantern', 'lotus'] as const;
const TABLES = ['wood', 'silk', 'mat'] as const;
const BACK_EMOJI: Record<(typeof BACKS)[number], string> = {
  umbrella: '☂️',
  elephant: '🐘',
  lantern: '🏮',
  lotus: '🪷',
};

type Look = { back: (typeof BACKS)[number]; table: (typeof TABLES)[number] };

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices = items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

function randomLook(previous?: Look): Look {
  return { back: pick(BACKS, previous?.back), table: pick(TABLES, previous?.table) };
}

/** How long two cards that don't pair stay face up. */
const SHOW_WRONG_MS = 1200;
/** How long a found pair shows before it settles. */
const MATCH_MS = 500;

/** One falling picture in the level-finished celebration. */
type Drop = {
  left: number;
  delay: number;
  duration: number;
  size: number;
  spin: number;
  drift: number;
  emoji: string;
};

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

function CardFace({ card }: { card: Card }) {
  const side = wordOf(card);
  const placement =
    card.concept === 'height' ? (card.side === 0 ? styles.placeHigh : styles.placeLow) : '';
  return (
    <span className={`${styles.face} ${styles.front}`} data-concept={card.concept}>
      <span className={`${styles.picture} ${placement}`} aria-hidden="true">
        {card.picture.emoji}
      </span>
      {card.picture.price && (
        <span className={styles.priceTag} data-side={card.side} aria-hidden="true">
          {card.picture.price}
        </span>
      )}
      <span className={styles.word}>
        {side.word}
        <span lang="th">{side.thai}</span>
      </span>
    </span>
  );
}

function OppositesMemoryContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } =
    useLessonState('descriptive-vocabulary');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [boards, setBoards] = useState<Board[] | null>(null);
  const [boardIndex, setBoardIndex] = useState(0);
  /** Cards face up right now (at most two), not counting found pairs. */
  const [open, setOpen] = useState<string[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  /** Cards seen face up at least once on this board. */
  const seenRef = useRef<Set<string>>(new Set());
  const [peeking, setPeeking] = useState(false);
  const [tries, setTries] = useState(0);
  /** Misses since the last pair found; after two, the opposite shines. */
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState<Message | null>(null);
  const [look, setLook] = useState<Look>({ back: 'umbrella', table: 'wood' });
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

  /** Lay out a board: all cards face up for a moment, then face down. */
  function startBoard(level: number, index: number): void {
    clearTimers();
    setBoardIndex(index);
    setOpen([]);
    setMatched([]);
    seenRef.current = new Set();
    setTries(0);
    setMisses(0);
    setMessage(null);
    setLook((previous) => randomLook(previous));
    setPeeking(true);
    speak('Look!');
    later(() => {
      setPeeking(false);
      speak('Find the opposites!');
    }, LEVELS[level].peekMs);
  }

  // Boards are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      const made = makeBoards(start);
      setLevelIndex(start);
      setBoards(made);
      setProgressLoaded(true);
      startBoard(start, 0);
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startBoard only uses setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  const board = boards?.[boardIndex];
  const cards = board?.cards ?? [];
  const boardComplete = board !== undefined && matched.length === cards.length;
  const isLastBoard = boardIndex === BOARDS_PER_LEVEL - 1;
  const levelComplete = boardComplete && isLastBoard;
  const lessonComplete = levelComplete && finishedLevels.every(Boolean);
  const pairsFound = matched.length / 2;
  const pairsTotal = cards.length / 2;

  // After two misses: with one card open, its opposites shine; with none, one card does.
  let hintKeys: string[] = [];
  if (showsHint(misses) && !boardComplete && !peeking && open.length < 2) {
    const waiting = cards.filter((card) => !matched.includes(card.key) && !open.includes(card.key));
    if (open.length === 1) {
      const first = cards.find((card) => card.key === open[0]);
      hintKeys = waiting.filter((card) => first && isPair(first, card)).map((card) => card.key);
    } else if (waiting[0]) {
      hintKeys = [waiting[0].key];
    }
  }

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button sits below the board: bring it into view.
  useEffect(() => {
    if (!boardComplete) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [boardComplete]);

  function celebrate(): void {
    const emojis = [...new Set(boards?.flatMap((entry) => entry.cards.map((card) => card.picture.emoji)))];
    setDrops(makeDrops(emojis));
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
  }

  function stopCelebrating(): void {
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
  }

  /** A level is saved as finished when its last board is cleared. */
  function finishLevel(): void {
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function flip(card: Card): void {
    if (peeking || boardComplete || open.length >= 2) return;
    if (matched.includes(card.key) || open.includes(card.key)) return;

    speak(wordOf(card).word);
    if (open.length === 0) {
      seenRef.current.add(card.key);
      setOpen([card.key]);
      return;
    }

    const first = cards.find((entry) => entry.key === open[0])!;
    // A miss is a real mistake only if an opposite of the first card was seen already.
    const couldKnow = cards.some(
      (entry) =>
        entry.key !== card.key &&
        isPair(first, entry) &&
        !matched.includes(entry.key) &&
        seenRef.current.has(entry.key),
    );
    seenRef.current.add(card.key);
    setOpen([first.key, card.key]);
    setTries((count) => count + 1);

    const a = wordOf(first);
    const b = wordOf(card);
    if (isPair(first, card)) {
      recordAnswer(true);
      setMisses(0);
      const nowMatched = [...matched, first.key, card.key];
      const done = nowMatched.length === cards.length;
      setMessage({ text: `${a.word} ↔ ${b.word} · ${a.thai} ↔ ${b.thai}`, ok: true });
      speak(`${a.word} and ${b.word}!${done ? ' Great memory!' : ''}`);
      later(() => {
        setMatched(nowMatched);
        setOpen([]);
        if (done) {
          setMessage({ text: 'Great memory! · ความจำดีมาก!', ok: true });
          if (isLastBoard) {
            finishLevel();
            celebrate();
          }
        }
      }, MATCH_MS);
      return;
    }

    if (couldKnow) recordAnswer(false);
    setMisses((count) => count + 1);
    setMessage(
      first.concept === card.concept
        ? { text: `Both are "${a.word}". Find the opposite! · ทั้งคู่คือ "${a.thai}" หาคำตรงข้าม`, ok: false }
        : { text: `"${a.word}" and "${b.word}" are not opposites. · ไม่ใช่คำตรงข้าม`, ok: false },
    );
    later(() => setOpen([]), SHOW_WRONG_MS);
  }

  function startLevel(index: number): void {
    stopCelebrating();
    const made = makeBoards(index);
    setLevelIndex(index);
    setBoards(made);
    startBoard(index, 0);
  }

  function nextBoard(): void {
    if (!boards) return;
    if (isLastBoard) {
      // On to the next level that isn't finished yet (or simply the next one).
      const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
      const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
      startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
      return;
    }
    startBoard(levelIndex, boardIndex + 1);
  }

  if (!progressLoaded || !board) return <LessonStateLoading error={loadError} />;

  const status = peeking
    ? 'Look at the cards! · ดูการ์ดให้ดี'
    : hintKeys.length > 0
      ? HINT_TEXT
      : message
        ? message.text
        : 'Find two opposites. · หาคำที่ตรงข้ามกัน';
  const completedLevels = finishedLevels.filter(Boolean).length;
  const foundPairs = cards
    .filter((card) => matched.includes(card.key) && card.side === 0)
    .map((card) => ({
      card,
      partner: cards.find((entry) => matched.includes(entry.key) && isPair(card, entry))!,
    }));

  return (
    <main className={styles.page} data-table={look.table}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/chiang-mai" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Opposites Memory</h1>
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
              {lessonComplete ? 'Every opposite found!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'หาคำตรงข้ามครบแล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={styles.workspace} aria-label="Opposites memory game">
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

        <div className={styles.infoRow}>
          <div
            className={styles.boardDots}
            role="img"
            aria-label={`Board ${boardIndex + 1} of ${BOARDS_PER_LEVEL}`}
          >
            {Array.from({ length: BOARDS_PER_LEVEL }, (_, index) => (
              <span
                key={index}
                className={`${styles.boardDot} ${index < boardIndex || (index === boardIndex && boardComplete) ? styles.boardDotDone : ''} ${index === boardIndex ? styles.boardDotCurrent : ''}`}
              />
            ))}
          </div>
          <span className={styles.chip} aria-label={`Pairs found: ${pairsFound} of ${pairsTotal}`}>
            🃏 {pairsFound}/{pairsTotal}
          </span>
          <span className={styles.chip} aria-label={`Tries: ${tries}`}>
            👆 {tries}
          </span>
        </div>

        <p
          className={`${styles.status} ${message && !message.ok && hintKeys.length === 0 && !peeking ? styles.statusError : ''} ${message?.ok && !peeking ? styles.statusOk : ''}`}
          aria-live="polite"
        >
          {status}
        </p>

        <div
          key={`board-${levelIndex}-${boardIndex}`}
          className={`${styles.board} ${peeking ? styles.boardPeeking : ''}`}
          data-count={cards.length}
          data-back={look.back}
          style={{ '--peek-ms': `${LEVELS[levelIndex].peekMs}ms` } as CSSProperties}
        >
          {peeking && <span className={styles.peekBar} aria-hidden="true" />}
          {cards.map((card, index) => {
            const isMatched = matched.includes(card.key);
            const isOpen = peeking || isMatched || open.includes(card.key);
            const wrongPair = open.length === 2 && open.includes(card.key) && !isPair(
              cards.find((entry) => entry.key === open[0])!,
              cards.find((entry) => entry.key === open[1])!,
            );
            const side = wordOf(card);
            return (
              <button
                key={card.key}
                type="button"
                className={[
                  styles.card,
                  isOpen ? styles.cardOpen : '',
                  isMatched ? styles.cardMatched : '',
                  wrongPair ? styles.cardWrong : '',
                  hintKeys.includes(card.key) ? hintStyles.shine : '',
                ].join(' ')}
                style={{ '--deal': `${index * 40}ms` } as CSSProperties}
                aria-label={isOpen ? `${side.word}: ${card.picture.name}` : 'Card, face down'}
                aria-pressed={isOpen}
                disabled={isMatched || boardComplete}
                onClick={() => flip(card)}
              >
                <span className={styles.cardInner}>
                  <span className={`${styles.face} ${styles.back}`} aria-hidden="true">
                    <span className={styles.backEmoji}>{BACK_EMOJI[look.back]}</span>
                  </span>
                  <CardFace card={card} />
                </span>
              </button>
            );
          })}
        </div>

        {foundPairs.length > 0 && (
          <ul className={styles.found} aria-label="Opposites found">
            {foundPairs.map(({ card, partner }) => (
              <li key={card.key}>
                {card.picture.emoji} {wordOf(card).word} ↔ {partner.picture.emoji} {wordOf(partner).word}
              </li>
            ))}
          </ul>
        )}

        {boardComplete && !lessonComplete ? (
          <button
            ref={(node) => {
              nextRef.current = node;
            }}
            className={styles.nextButton}
            type="button"
            onClick={nextBoard}
          >
            {isLastBoard ? 'Next level · ด่านต่อไป' : 'Next board · กระดานต่อไป'} →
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

export default function OppositesMemory() {
  return (
    <>
      <OppositesMemoryContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
