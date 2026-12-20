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
import styles from './FoodMarket.module.css';
import {
  FOODS,
  MARKET_LEVELS,
  ROUNDS_PER_LEVEL,
  lineEnglish,
  makeRounds,
  orderEnglish,
  orderThai,
  type MarketRound,
} from './market';
import { MARKET_THEMES, scatterDecor, type DecorItem, type MarketTheme } from './themes';

type Message = { text: string; ok: boolean };

const DRAG_TYPE = 'text/plain';

/**
 * The parts of the market picked at random for every order, so it never looks quite the
 * same twice: which market it is, who is buying, the awning colors, what they carry the
 * food in and the pictures in the background.
 */
const CUSTOMERS = ['👵🏻', '👴🏽', '👩🏻', '👨🏽', '👧🏻', '👦🏽', '🧑🏻‍🦱', '👩🏽‍🦳', '🧒🏽', '👱🏻‍♀️'] as const;
const AWNINGS = ['red', 'green', 'blue', 'orange', 'purple'] as const;
const CONTAINERS = ['basket', 'bag', 'tray'] as const;

type Look = {
  theme: MarketTheme;
  decor: DecorItem[];
  customer: (typeof CUSTOMERS)[number];
  awning: (typeof AWNINGS)[number];
  container: (typeof CONTAINERS)[number];
};

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices = items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

/** A new random look; the market, customer and awning always change from the last one. */
function randomLook(previous?: Look): Look {
  const theme = pick(MARKET_THEMES, previous?.theme);
  return {
    theme,
    decor: scatterDecor(theme),
    customer: pick(CUSTOMERS, previous?.customer),
    awning: pick(AWNINGS, previous?.awning),
    container: pick(CONTAINERS),
  };
}

const FIRST_LOOK: Look = {
  theme: MARKET_THEMES[0],
  decor: [],
  customer: '👵🏻',
  awning: 'red',
  container: 'basket',
};

/** One falling food in the level-finished celebration. */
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

/** The food of the level just finished, falling. */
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

function FoodMarketContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('food');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => MARKET_LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(MARKET_LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [rounds, setRounds] = useState<MarketRound[] | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [basket, setBasket] = useState<string[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  /** Wrong taps since the last right one; after two, the food to take next shines. */
  const [misses, setMisses] = useState(0);
  /** The food just tapped wrongly, shaken for a moment. */
  const [wrongFood, setWrongFood] = useState<string | null>(null);
  const wrongTimer = useRef<number | undefined>(undefined);
  const [look, setLook] = useState<Look>(FIRST_LOOK);
  /** Coins the customers paid this visit: one per food handed over. */
  const [coins, setCoins] = useState(0);
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  useEffect(() => {
    pingLessonOpen();
    return () => {
      window.clearTimeout(wrongTimer.current);
      window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  // Orders are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? MARKET_LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      setLevelIndex(start);
      setRounds(makeRounds(start));
      setLook(randomLook());
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  const round = rounds?.[roundIndex];
  const english = round ? orderEnglish(round.order) : '';
  const totalWanted = round ? round.order.reduce((sum, line) => sum + line.qty, 0) : 0;
  const countOf = (food: string): number => basket.filter((id) => id === food).length;
  const roundComplete = round !== undefined && basket.length === totalWanted;
  const isLastRound = roundIndex === ROUNDS_PER_LEVEL - 1;
  const levelComplete = roundComplete && isLastRound;
  const lessonComplete = levelComplete && finishedLevels.every(Boolean);
  /** The food to take next: what shines after two wrong taps. */
  const neededFood = round?.order.find((line) => countOf(line.food) < line.qty)?.food;
  const hintFood = !roundComplete && showsHint(misses) ? neededFood : undefined;

  useEffect(() => {
    if (english) speak(english);
  }, [english]);

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button sits below the shelf: bring it into view.
  useEffect(() => {
    if (!roundComplete) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [roundComplete]);

  function celebrate(emojis: string[]): void {
    setDrops(makeDrops(emojis));
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
  }

  function stopCelebrating(): void {
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
  }

  /** A level is saved as finished when its last order is done. */
  function finishLevel(): void {
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function wrongTap(food: string, text: string): void {
    recordAnswer(false);
    setMisses((count) => count + 1);
    setWrongFood(food);
    window.clearTimeout(wrongTimer.current);
    wrongTimer.current = window.setTimeout(() => setWrongFood(null), 450);
    setMessage({ text, ok: false });
  }

  function addToBasket(food: string): void {
    if (!round || roundComplete) return;
    const item = FOODS[food];
    const line = round.order.find((entry) => entry.food === food);
    if (!line) {
      speak(item.name);
      wrongTap(food, 'Not in the order. · ไม่ได้สั่ง');
      return;
    }
    if (countOf(food) >= line.qty) {
      wrongTap(food, 'That is enough! · พอแล้ว');
      return;
    }

    recordAnswer(true);
    setMisses(0);
    const done = basket.length + 1 === totalWanted;
    setBasket([...basket, food]);
    if (!done) {
      setMessage(null);
      speak(item.name);
      return;
    }
    setCoins((count) => count + totalWanted);
    setMessage({ text: 'Thank you! · ขอบคุณ!', ok: true });
    speak([item.name, 'Thank you!']);
    if (isLastRound) {
      finishLevel();
      const emojis = [...new Set(rounds?.flatMap((entry) => entry.order.map((l) => FOODS[l.food].emoji)))];
      celebrate(emojis);
    }
  }

  function resetOrder(): void {
    setBasket([]);
    setMessage(null);
    setMisses(0);
    setWrongFood(null);
    setLook((previous) => randomLook(previous));
  }

  function startLevel(index: number): void {
    stopCelebrating();
    resetOrder();
    setLevelIndex(index);
    setRoundIndex(0);
    setRounds(makeRounds(index));
  }

  function nextRound(): void {
    if (isLastRound) {
      // On to the next level that isn't finished yet (or simply the next one).
      const order = MARKET_LEVELS.map((_, offset) => (levelIndex + 1 + offset) % MARKET_LEVELS.length);
      const open = order.find((index) => !finishedLevelsRef.current[index]);
      startLevel(open ?? (levelIndex + 1) % MARKET_LEVELS.length);
      return;
    }
    resetOrder();
    setRoundIndex((value) => value + 1);
  }

  if (!progressLoaded || !round) return <LessonStateLoading error={loadError} />;

  const status = hintFood ? HINT_TEXT : message ? message.text : '';
  const completedLevels = finishedLevels.filter(Boolean).length;

  return (
    <main className={styles.page} data-theme={look.theme.id}>
      <div key={`scene-${levelIndex}-${roundIndex}`} className={styles.scene} aria-hidden="true">
        {look.decor.map((item, index) => (
          <span
            key={index}
            className={`${styles.decor} ${styles[`decor-${item.motion}`]}`}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              fontSize: item.size,
              animationDelay: `${item.motion === 'drift' ? item.delay : item.delay / 10}s`,
              animationDuration: `${item.duration}s`,
            }}
          >
            {item.emoji}
          </span>
        ))}
      </div>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/chiang-mai" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Food Market</h1>
        <span className={styles.lessonTag}>
          LEVEL {levelIndex + 1}/{MARKET_LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}
      {drops && (
        <div className={styles.celebration} aria-hidden="true">
          <div className={styles.burst}>
            <p className={styles.burstText}>
              {lessonComplete ? 'Every order done!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'ส่งของครบทุกออเดอร์!' : 'ผ่านด่านแล้ว!'}</span>
            </p>
          </div>
          {drops.map((drop, index) => (
            <span
              key={index}
              className={styles.fallingFood}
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

      <section className={styles.workspace} aria-label="Food market game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <div className={styles.gameLayout}>
          <div className={styles.stageArea}>
            <ol
              className={styles.levels}
              aria-label={`Levels completed: ${completedLevels} of ${MARKET_LEVELS.length}`}
            >
              {MARKET_LEVELS.map((item, index) => {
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

            <div className={styles.progressRow}>
              <div
                className={styles.orderDots}
                role="img"
                aria-label={`Order ${roundIndex + 1} of ${ROUNDS_PER_LEVEL}`}
              >
                {Array.from({ length: ROUNDS_PER_LEVEL }, (_, index) => (
                  <span
                    key={index}
                    className={`${styles.orderDot} ${index < roundIndex || (index === roundIndex && roundComplete) ? styles.orderDotDone : ''} ${index === roundIndex ? styles.orderDotCurrent : ''}`}
                  />
                ))}
              </div>
              <span key={coins} className={styles.coinCount} aria-label={`${coins} coins`}>
                🪙 {coins}
              </span>
            </div>

            <p key={`sign-${levelIndex}-${roundIndex}`} className={styles.marketSign}>
              <span aria-hidden="true">{look.theme.icon}</span> {look.theme.title} ·{' '}
              <span lang="th">{look.theme.titleTh}</span>
            </p>

            <div className={styles.stall} data-awning={look.awning}>
              <span className={styles.awning} aria-hidden="true" />
              {look.theme.garland && (
                <span className={styles.garland} aria-hidden="true">
                  {Array.from({ length: 7 }, (_, index) => (
                    <span key={index} style={{ animationDelay: `${index * -0.35}s` }}>
                      {look.theme.garland}
                    </span>
                  ))}
                </span>
              )}
              <div className={styles.customerRow}>
                <span
                  key={`${levelIndex}-${roundIndex}`}
                  className={`${styles.customer} ${roundComplete ? styles.customerHappy : ''}`}
                  aria-hidden="true"
                >
                  {look.customer}
                </span>
                <div className={styles.bubble}>
                  <h2 className={styles.instruction}>“{english}”</h2>
                  <p className={styles.instructionThai} lang="th">
                    {orderThai(round.order)}
                  </p>
                </div>
              </div>
              {roundComplete && (
                <span className={styles.payment} aria-hidden="true">
                  {Array.from({ length: Math.min(totalWanted, 5) }, (_, index) => (
                    <span key={index} style={{ animationDelay: `${index * 0.12}s` }}>
                      🪙
                    </span>
                  ))}
                </span>
              )}
            </div>
            {look.theme.id === 'cart' && (
              <span className={styles.wheels} aria-hidden="true">
                <span />
                <span />
              </span>
            )}

            <p
              className={`${styles.status} ${message && !message.ok && !hintFood ? styles.statusError : ''}`}
              aria-live="polite"
            >
              {status}
            </p>

            <div
              className={`${styles.basket} ${roundComplete ? styles.basketFull : ''}`}
              data-container={look.container}
              role="group"
              aria-label={`Shopping ${look.container}: ${basket.length} of ${totalWanted}`}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault();
                const food = event.dataTransfer.getData(DRAG_TYPE);
                if (Object.hasOwn(FOODS, food)) addToBasket(food);
              }}
            >
              <span className={styles.basketHandle} aria-hidden="true" />
              <span className={styles.basketBody}>
                {Array.from({ length: totalWanted }, (_, index) => (
                  <span
                    className={`${styles.basketSlot} ${basket[index] ? styles.basketSlotFilled : ''}`}
                    key={index}
                  >
                    {basket[index] ? FOODS[basket[index]].emoji : ''}
                  </span>
                ))}
              </span>
            </div>

            <ul className={styles.orderList} aria-label="Order">
              {round.order.map((line) => (
                <li key={line.food} className={countOf(line.food) >= line.qty ? styles.orderDone : ''}>
                  {FOODS[line.food].emoji} {lineEnglish(line)}{' '}
                  <span>
                    {countOf(line.food)}/{line.qty}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <aside className={styles.toolPanel} aria-label="Shelf">
            <h2 className={styles.panelTitle}>
              Shelf · <span lang="th">ชั้นวางของ</span>
            </h2>
            <p className={styles.panelHint}>
              Tap the food for the basket. · <span lang="th">แตะอาหารเพื่อใส่ตะกร้า</span>
            </p>
            <div className={styles.shelfGrid}>
              {round.shelf.map((food) => {
                const item = FOODS[food];
                return (
                  <button
                    className={`${styles.shelfItem} ${wrongFood === food ? styles.wrong : ''} ${hintFood === food ? hintStyles.shine : ''}`}
                    key={food}
                    type="button"
                    draggable
                    aria-label={item.name}
                    disabled={roundComplete}
                    onClick={() => addToBasket(food)}
                    onDragStart={(event) => {
                      event.dataTransfer.setData(DRAG_TYPE, food);
                      event.dataTransfer.effectAllowed = 'copy';
                    }}
                  >
                    <span className={styles.shelfEmoji} aria-hidden="true">
                      {item.emoji}
                    </span>
                    <span className={styles.shelfLabel}>{item.name}</span>
                    <span className={styles.shelfThai} lang="th">
                      {item.thai}
                    </span>
                  </button>
                );
              })}
            </div>
            <button className={styles.secondaryButton} type="button" onClick={() => speak(english)}>
              🔊 Hear it again · ฟังอีกครั้ง
            </button>
            {roundComplete && !lessonComplete ? (
              <button
                ref={(node) => {
                  nextRef.current = node;
                }}
                className={styles.nextButton}
                type="button"
                onClick={nextRound}
              >
                {isLastRound ? 'Next level · ด่านต่อไป' : 'Next order · ออเดอร์ต่อไป'} →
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
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function FoodMarket() {
  return (
    <>
      <FoodMarketContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
