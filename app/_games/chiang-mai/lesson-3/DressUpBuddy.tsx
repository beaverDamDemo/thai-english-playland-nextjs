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
import ClothingIcon, { CLOTHING_PATTERNS, type ClothingPattern } from './ClothingIcon';
import styles from './DressUpBuddy.module.css';
import {
  CLOTHING_KINDS,
  COLOR_INFO,
  LEVELS,
  ROUNDS_PER_LEVEL,
  SUITCASE_ITEMS,
  correctIds,
  makeRounds,
  parseClothingId,
  roundInstruction,
  type ClothesRound,
} from './clothes';
import {
  DRESS_SCENES,
  SCENES,
  scatterDecor,
  tripScene,
  type DecorItem,
  type Scene,
} from './scenes';

type Message = { text: string; ok: boolean };

const DRAG_TYPE = 'text/plain';

/** Picked at random for every round, so the buddy and the place keep changing. */
const SKINS = ['#f6d3b0', '#eec19a', '#d9a172', '#b97f52', '#8d5a36'] as const;
const HAIR_STYLES = ['short', 'long', 'bun', 'spiky', 'curly', 'none'] as const;
const HAIR_COLORS = ['#2b2118', '#5a3a22', '#a0652e', '#e0b25a', '#c4492f', '#7b5aa6'] as const;
const CASE_COLORS = ['brown', 'red', 'blue', 'green', 'purple'] as const;
const STICKERS = ['✈️', '🌍', '⭐', '🐘', '🏝️', '🗻', '❤️', '🌈', '🚂'] as const;

type HairStyle = (typeof HAIR_STYLES)[number];

type Look = {
  scene: Scene;
  decor: DecorItem[];
  skin: string;
  hair: HairStyle;
  hairColor: string;
  /** Stripes, dots or plain, per piece of clothing in this round. */
  patterns: Record<string, ClothingPattern>;
  caseColor: (typeof CASE_COLORS)[number];
  stickers: string[];
};

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices = items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

/** A new look for a round; the place, buddy's hair and suitcase change from the last one. */
function lookFor(round: ClothesRound, previous?: Look): Look {
  const sceneId =
    round.type === 'suitcase' ? tripScene(round.trip) : pick(DRESS_SCENES, previous?.scene.id);
  const scene = SCENES[sceneId];
  return {
    scene,
    decor: scatterDecor(scene),
    skin: pick(SKINS, previous?.skin as (typeof SKINS)[number] | undefined),
    hair: pick(HAIR_STYLES, previous?.hair),
    hairColor: pick(HAIR_COLORS),
    patterns: Object.fromEntries(round.tray.map((id) => [id, pick(CLOTHING_PATTERNS)])),
    caseColor: pick(CASE_COLORS, previous?.caseColor),
    stickers: [pick(STICKERS), pick(STICKERS), pick(STICKERS)],
  };
}

/** One falling piece in the level-finished celebration. */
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
const CELEBRATION_EMOJIS = ['👕', '👖', '👒', '🧢', '👟', '🧦', '🧣', '👗', '🕶️'];

function makeDrops(): Drop[] {
  return Array.from({ length: 26 }, (_, index) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.9,
    duration: 1.8 + Math.random() * 1.2,
    size: 22 + Math.random() * 18,
    spin: (Math.random() < 0.5 ? -1 : 1) * (90 + Math.random() * 360),
    drift: (Math.random() - 0.5) * 120,
    emoji: CELEBRATION_EMOJIS[index % CELEBRATION_EMOJIS.length],
  }));
}

/** The buddy's hair, drawn over the head (centre 100,70, radius 40). */
function Hair({ style, color }: { style: HairStyle; color: string }) {
  const props = { fill: color, stroke: '#3f4448', strokeWidth: 3, strokeLinejoin: 'round' as const };
  switch (style) {
    case 'short':
      return <path {...props} d="M60 66 Q58 26 100 26 Q142 26 140 66 Q128 44 100 44 Q72 44 60 66 Z" />;
    case 'long':
      return (
        <path
          {...props}
          d="M58 72 Q54 24 100 26 Q146 24 142 72 L146 124 Q132 128 127 112 L130 68 Q120 46 100 46 Q80 46 70 68 L73 112 Q68 128 54 124 Z"
        />
      );
    case 'bun':
      return (
        <g>
          <circle {...props} cx="100" cy="24" r="15" />
          <path {...props} d="M60 66 Q58 30 100 30 Q142 30 140 66 Q128 46 100 46 Q72 46 60 66 Z" />
        </g>
      );
    case 'spiky':
      return (
        <path
          {...props}
          d="M60 64 L62 36 L76 46 L82 22 L96 40 L104 18 L114 40 L124 24 L128 46 L140 36 L140 64 Q128 46 100 46 Q72 46 60 64 Z"
        />
      );
    case 'curly':
      return (
        <g>
          {[
            [66, 50], [78, 36], [94, 30], [110, 30], [124, 38], [134, 52], [62, 66], [138, 66],
          ].map(([cx, cy]) => (
            <circle key={`${cx}-${cy}`} {...props} cx={cx} cy={cy} r="12" />
          ))}
        </g>
      );
    default:
      return null;
  }
}

function DressUpBuddyContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('clothing');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [rounds, setRounds] = useState<ClothesRound[] | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [placed, setPlaced] = useState<string[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  /** Wrong taps since the last right one; after two, the piece to take next shines. */
  const [misses, setMisses] = useState(0);
  /** The piece just tapped wrongly, shaken for a moment. */
  const [wrongId, setWrongId] = useState<string | null>(null);
  const wrongTimer = useRef<number | undefined>(undefined);
  const [look, setLook] = useState<Look | null>(null);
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

  // Rounds are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      const made = makeRounds(start);
      setLevelIndex(start);
      setRounds(made);
      setLook(lookFor(made[0]));
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  const round = rounds?.[roundIndex];
  const instruction = round ? roundInstruction(round) : { en: '', th: '' };
  const wanted = round ? correctIds(round) : [];
  const roundComplete = round !== undefined && placed.length === wanted.length;
  const isLastRound = roundIndex === ROUNDS_PER_LEVEL - 1;
  const levelComplete = roundComplete && isLastRound;
  const lessonComplete = levelComplete && finishedLevels.every(Boolean);
  /** The piece to take next: what shines after two wrong taps. */
  const neededId = wanted.find((id) => !placed.includes(id));
  const hintId = !roundComplete && showsHint(misses) ? neededId : undefined;

  useEffect(() => {
    if (instruction.en) speak(instruction.en);
  }, [instruction.en, roundIndex, levelIndex]);

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 2800);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button sits below the clothes: bring it into view.
  useEffect(() => {
    if (!roundComplete) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [roundComplete]);

  function nameOf(id: string): string {
    if (round?.type === 'suitcase') return SUITCASE_ITEMS[id].name;
    const { kind, color } = parseClothingId(id);
    return `${color} ${kind}`;
  }

  function celebrate(): void {
    setDrops(makeDrops());
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
  }

  function stopCelebrating(): void {
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
  }

  /** A level is saved as finished when its last round is done. */
  function finishLevel(): void {
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function wrongTap(id: string, text: string): void {
    recordAnswer(false);
    speak(nameOf(id));
    setMisses((count) => count + 1);
    setWrongId(id);
    window.clearTimeout(wrongTimer.current);
    wrongTimer.current = window.setTimeout(() => setWrongId(null), 450);
    setMessage({ text, ok: false });
  }

  function attempt(id: string): void {
    if (!round || roundComplete || placed.includes(id) || !round.tray.includes(id)) return;

    if (!wanted.includes(id)) {
      if (round.type === 'suitcase') {
        wrongTap(id, 'Not for this trip. · ไม่ใช่ของสำหรับทริปนี้');
      } else {
        const { kind } = parseClothingId(id);
        const kindWanted = round.targets.some((target) => target.kind === kind);
        wrongTap(
          id,
          kindWanted ? 'Listen for the color. · ฟังสีให้ดี' : 'Not this one. · ไม่ใช่ชิ้นนี้',
        );
      }
      return;
    }

    recordAnswer(true);
    setMisses(0);
    const done = placed.length + 1 === wanted.length;
    setPlaced([...placed, id]);
    if (!done) {
      setMessage(null);
      speak(nameOf(id));
      return;
    }
    setMessage({ text: 'Great job! · เก่งมาก!', ok: true });
    speak([nameOf(id), 'Great job!']);
    if (isLastRound) {
      finishLevel();
      celebrate();
    }
  }

  function startRound(nextRounds: ClothesRound[], index: number): void {
    setPlaced([]);
    setMessage(null);
    setMisses(0);
    setWrongId(null);
    setRoundIndex(index);
    setLook((previous) => lookFor(nextRounds[index], previous ?? undefined));
  }

  function startLevel(index: number): void {
    stopCelebrating();
    const made = makeRounds(index);
    setLevelIndex(index);
    setRounds(made);
    startRound(made, 0);
  }

  function nextRound(): void {
    if (!rounds) return;
    if (isLastRound) {
      // On to the next level that isn't finished yet (or simply the next one).
      const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
      const open = order.find((index) => !finishedLevelsRef.current[index]);
      startLevel(open ?? (levelIndex + 1) % LEVELS.length);
      return;
    }
    startRound(rounds, roundIndex + 1);
  }

  if (!progressLoaded || !round || !look) return <LessonStateLoading error={loadError} />;

  const status = hintId ? HINT_TEXT : message ? message.text : '';
  const completedLevels = finishedLevels.filter(Boolean).length;
  const roundKey = `${levelIndex}-${roundIndex}`;

  function renderTrayItem(id: string) {
    const gone = placed.includes(id);
    const className = [
      styles.trayItem,
      gone ? styles.trayItemGone : '',
      wrongId === id ? styles.wrong : '',
      hintId === id ? hintStyles.shine : '',
    ].join(' ');
    const common = {
      type: 'button' as const,
      className,
      draggable: !gone,
      disabled: gone || roundComplete,
      'aria-hidden': gone || undefined,
      onClick: () => attempt(id),
      onDragStart: (event: React.DragEvent<HTMLButtonElement>) => {
        event.dataTransfer.setData(DRAG_TYPE, id);
        event.dataTransfer.effectAllowed = 'move';
      },
    };

    if (round!.type === 'dress') {
      const { kind, color } = parseClothingId(id);
      return (
        <button key={id} {...common} aria-label={`${color} ${kind}`}>
          <ClothingIcon
            kind={kind}
            color={COLOR_INFO[color].hex}
            pattern={look!.patterns[id]}
            className={styles.trayIcon}
          />
          <span className={styles.trayLabel}>{color}</span>
          <span className={styles.trayThai} lang="th">
            สี{COLOR_INFO[color].thai}
          </span>
        </button>
      );
    }

    const item = SUITCASE_ITEMS[id];
    return (
      <button key={id} {...common} aria-label={item.name}>
        <span className={styles.trayEmoji} aria-hidden="true">
          {item.emoji}
        </span>
        <span className={styles.trayLabel}>{item.name}</span>
        <span className={styles.trayThai} lang="th">
          {item.thai}
        </span>
      </button>
    );
  }

  const dropProps = {
    onDragOver: (event: React.DragEvent<HTMLElement>) => event.preventDefault(),
    onDrop: (event: React.DragEvent<HTMLElement>) => {
      event.preventDefault();
      const id = event.dataTransfer.getData(DRAG_TYPE);
      if (id) attempt(id);
    },
  };

  return (
    <main className={styles.page} data-scene={look.scene.id}>
      <div key={`scene-${roundKey}`} className={styles.scene} aria-hidden="true">
        {look.decor.map((item, index) => (
          <span
            key={index}
            className={`${styles.decor} ${styles[`decor-${item.motion}`]}`}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              fontSize: item.size,
              animationDelay: `${item.delay}s`,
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
        <h1 className={styles.headerTitle}>Dress-Up Buddy</h1>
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
              {lessonComplete ? 'All dressed up!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'แต่งตัวครบทุกด่าน!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={styles.workspace} aria-label="Clothes game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <div className={styles.gameLayout}>
          <div className={styles.stageArea}>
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

            <div
              className={styles.roundDots}
              role="img"
              aria-label={`Round ${roundIndex + 1} of ${ROUNDS_PER_LEVEL}`}
            >
              {Array.from({ length: ROUNDS_PER_LEVEL }, (_, index) => (
                <span
                  key={index}
                  className={`${styles.roundDot} ${index < roundIndex || (index === roundIndex && roundComplete) ? styles.roundDotDone : ''} ${index === roundIndex ? styles.roundDotCurrent : ''}`}
                />
              ))}
            </div>

            <p key={`sign-${roundKey}`} className={styles.sceneSign}>
              <span aria-hidden="true">{look.scene.icon}</span> {look.scene.title} ·{' '}
              <span lang="th">{look.scene.titleTh}</span>
            </p>

            <div className={styles.heading}>
              <h2 className={styles.instruction}>{instruction.en}</h2>
              <p className={styles.instructionThai} lang="th">
                {instruction.th}
              </p>
              <p
                className={`${styles.status} ${message && !message.ok && !hintId ? styles.statusError : ''}`}
                aria-live="polite"
              >
                {status}
              </p>
            </div>

            {round.type === 'dress' ? (
              <div
                key={`buddy-${roundKey}`}
                className={`${styles.buddy} ${roundComplete ? styles.buddyHappy : ''}`}
                role="group"
                aria-label={`Buddy: wearing ${placed.length} of ${wanted.length}`}
                {...dropProps}
              >
                <span className={styles.buddyShadow} aria-hidden="true" />
                <svg className={styles.buddyBody} viewBox="0 0 200 360" aria-hidden="true">
                  <g stroke="#3f4448" strokeWidth="3" fill="#eef2f4">
                    <rect x="38" y="122" width="22" height="98" rx="11" />
                    <rect x="140" y="122" width="22" height="98" rx="11" />
                    <rect x="72" y="214" width="26" height="110" rx="12" />
                    <rect x="102" y="214" width="26" height="110" rx="12" />
                    <rect x="68" y="116" width="64" height="104" rx="12" />
                  </g>
                  <g stroke="#3f4448" strokeWidth="3" fill={look.skin}>
                    <rect x="92" y="104" width="16" height="16" />
                    <circle cx="100" cy="70" r="40" />
                    <circle cx="49" cy="226" r="11" />
                    <circle cx="151" cy="226" r="11" />
                    <ellipse cx="85" cy="330" rx="20" ry="10" />
                    <ellipse cx="115" cy="330" rx="20" ry="10" />
                  </g>
                  <Hair style={look.hair} color={look.hairColor} />
                  <g className={styles.eyes}>
                    <circle cx="86" cy="68" r="4.5" fill="#3f4448" />
                    <circle cx="114" cy="68" r="4.5" fill="#3f4448" />
                  </g>
                  <circle cx="76" cy="82" r="6" fill="#ff8f8f" opacity="0.45" />
                  <circle cx="124" cy="82" r="6" fill="#ff8f8f" opacity="0.45" />
                  {roundComplete ? (
                    <path d="M84 86 Q100 106 116 86 Z" fill="#c2413a" stroke="#3f4448" strokeWidth="3" strokeLinejoin="round" />
                  ) : (
                    <path d="M86 88 Q100 98 114 88" fill="none" stroke="#3f4448" strokeWidth="3" strokeLinecap="round" />
                  )}
                </svg>
                {CLOTHING_KINDS.map((kind) => {
                  const wornId = placed.find((id) => parseClothingId(id).kind === kind);
                  const isWanted = round.targets.some((target) => target.kind === kind);
                  if (!wornId && !isWanted) return null;
                  return (
                    <span className={`${styles.slot} ${styles[`slot_${kind}`]}`} key={kind} aria-hidden="true">
                      {wornId ? (
                        <ClothingIcon
                          kind={kind}
                          color={COLOR_INFO[parseClothingId(wornId).color].hex}
                          pattern={look.patterns[wornId]}
                          className={`${styles.slotIcon} ${styles.slotWorn}`}
                        />
                      ) : (
                        <ClothingIcon kind={kind} color="#ffffff" className={`${styles.slotIcon} ${styles.slotHint}`} />
                      )}
                    </span>
                  );
                })}
              </div>
            ) : (
              <div
                className={`${styles.suitcase} ${roundComplete ? styles.suitcaseDone : ''}`}
                data-case={look.caseColor}
                role="group"
                aria-label={`Suitcase: ${placed.length} of ${wanted.length} packed`}
                {...dropProps}
              >
                <span className={styles.suitcaseHandle} aria-hidden="true" />
                <span className={styles.suitcaseBody}>
                  {look.stickers.map((sticker, index) => (
                    <span key={index} className={styles.sticker} data-spot={index} aria-hidden="true">
                      {sticker}
                    </span>
                  ))}
                  {wanted.map((_, index) => {
                    const id = placed[index];
                    return (
                      <span className={`${styles.suitcaseSlot} ${id ? styles.suitcaseSlotFilled : ''}`} key={index}>
                        {id ? SUITCASE_ITEMS[id].emoji : ''}
                      </span>
                    );
                  })}
                </span>
              </div>
            )}
          </div>

          <aside className={styles.toolPanel} aria-label={round.type === 'dress' ? 'Clothes' : 'Things to pack'}>
            <h2 className={styles.panelTitle}>
              {round.type === 'dress' ? 'Clothes · ' : 'Things to pack · '}
              <span lang="th">{round.type === 'dress' ? 'เสื้อผ้า' : 'ของที่จะเก็บ'}</span>
            </h2>
            <p className={styles.panelHint}>
              {round.type === 'dress' ? 'Tap to put it on. · ' : 'Tap to pack it. · '}
              <span lang="th">{round.type === 'dress' ? 'แตะเพื่อใส่' : 'แตะเพื่อเก็บใส่กระเป๋า'}</span>
            </p>
            <div className={styles.trayGrid}>{round.tray.map(renderTrayItem)}</div>
            <button className={styles.secondaryButton} type="button" onClick={() => speak(instruction.en)}>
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
                {isLastRound ? 'Next level · ด่านต่อไป' : 'Next · ต่อไป'} →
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

export default function DressUpBuddy() {
  return (
    <>
      <DressUpBuddyContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
