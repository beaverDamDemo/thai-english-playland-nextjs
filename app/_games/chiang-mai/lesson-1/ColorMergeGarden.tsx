'use client';

import Link from 'next/link';
import Image from 'next/image';
import MusicToggle from '../../../_components/MusicToggle';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { getMusicEnabled } from '@/app/_lib/client/music';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import styles from './ColorMergeGarden.module.css';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { useZoneTheme } from '@/app/_lib/client/useZoneTheme';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import {
  LessonStateLoading,
  LessonStateSaveError,
} from '@/app/_games/starter/_components/LessonStateNotice';
import {
  activeColorsForLevel,
  COLOR_THAI,
  MAX_GARDEN_LEVEL,
  type ColorName,
} from '@/app/_games/starter/lessonState';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { speak } from '@/app/_lib/client/speech';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { CHIANG_MAI_LESSON_COUNT } from '@/app/_games/curriculum';

type Tile =
  | { id: number; color: ColorName; representation: 'word'; word: string }
  | { id: number; color: ColorName; representation: 'swatch' };

const MAX_LEVEL = MAX_GARDEN_LEVEL;

type Message = { en: string; th: string };

const MSG_RESTORED: Message = {
  en: 'Progress restored. Keep matching.',
  th: 'กู้คืนความคืบหน้าแล้ว จับคู่ต่อได้เลย',
};
const MSG_NEW_LEVEL: Message = {
  en: 'Match each color word with its solid color tile.',
  th: 'จับคู่คำศัพท์สีกับช่องสีที่ตรงกัน',
};

/** Each level has its own garden bed. */
const BEDS = ['wood', 'stone', 'bamboo', 'clay'] as const;

/**
 * The parts of the look picked at random for every new board, so the garden never
 * looks quite the same twice: how the word labels and paint tiles look, and which
 * little visitor walks along the bed.
 */
const LABEL_STYLES = ['tag', 'packet', 'stake'] as const;
const PAINT_STYLES = ['gloss', 'blob', 'pot'] as const;
const VISITORS = ['🐞', '🐌', '🐝', '🐛', '🦋'] as const;

type Look = {
  label: (typeof LABEL_STYLES)[number];
  paint: (typeof PAINT_STYLES)[number];
  visitor: (typeof VISITORS)[number];
};

const FIRST_LOOK: Look = { label: 'tag', paint: 'gloss', visitor: '🐞' };

function pick<T>(items: readonly T[], avoid?: T): T {
  const choices =
    items.length > 1 ? items.filter((item) => item !== avoid) : items;
  return choices[Math.floor(Math.random() * choices.length)];
}

/** A new random look; the labels and visitor always change from the last one. */
function randomLook(previous?: Look): Look {
  return {
    label: pick(LABEL_STYLES, previous?.label),
    paint: pick(PAINT_STYLES),
    visitor: pick(VISITORS, previous?.visitor),
  };
}

/** One falling petal (or little flower) in the level-finished celebration. */
type Petal = {
  left: number;
  delay: number;
  duration: number;
  size: number;
  spin: number;
  drift: number;
  color: ColorName;
  flower?: string;
};

const CELEBRATION_MS = 3200;
const CELEBRATION_FLOWERS = ['🌸', '🌼', '🌷', '🌺'];

/** Petals in the colors the learner just matched, with a few flowers mixed in. */
function makePetals(colors: ColorName[]): Petal[] {
  return Array.from({ length: 34 }, (_, index) => ({
    left: Math.random() * 100,
    delay: Math.random() * 0.9,
    duration: 1.8 + Math.random() * 1.2,
    size: 10 + Math.random() * 12,
    spin: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 540),
    drift: (Math.random() - 0.5) * 120,
    color: colors[index % colors.length],
    flower:
      index % 6 === 0
        ? CELEBRATION_FLOWERS[
            Math.floor(Math.random() * CELEBRATION_FLOWERS.length)
          ]
        : undefined,
  }));
}

function colorWord(color: ColorName): string {
  return color[0].toUpperCase() + color.slice(1);
}

function playMatchSound(levelComplete: boolean): void {
  if (!getMusicEnabled() || typeof window === 'undefined') return;

  try {
    const audioContext = new window.AudioContext();
    const now = audioContext.currentTime;
    const notes = levelComplete ? [523, 659, 784] : [523, 659];

    notes.forEach((frequency, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const startAt = now + index * 0.14;

      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(0.055, startAt + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + 0.2);
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.21);

      if (index === notes.length - 1) {
        oscillator.onended = () => void audioContext.close();
      }
    });
    void audioContext.resume();
  } catch {
    // Audio is optional; continue silently if the browser does not support it.
  }
}

function createBoard(level: number, deterministic = false): (Tile | null)[] {
  const tiles = activeColorsForLevel(level).flatMap((color, colorIndex) => [
    {
      id: colorIndex * 2,
      color,
      representation: 'word' as const,
      word: colorWord(color),
    },
    {
      id: colorIndex * 2 + 1,
      color,
      representation: 'swatch' as const,
    },
  ]);

  if (deterministic) {
    tiles.sort((first, second) => {
      const tileCount = tiles.length;
      return ((first.id * 5) % tileCount) - ((second.id * 5) % tileCount);
    });
  } else {
    for (let index = tiles.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(Math.random() * (index + 1));
      [tiles[index], tiles[swapIndex]] = [tiles[swapIndex], tiles[index]];
    }
  }

  if (level === 1) {
    return [...tiles.slice(0, 4), null, ...tiles.slice(4)];
  }

  return tiles;
}

function ColorMergeGardenContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } =
    useLessonState('color-mixing');
  const [level, setLevel] = useState(1);
  const [board, setBoard] = useState<(Tile | null)[]>(() =>
    createBoard(1, true),
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [matchedColors, setMatchedColors] = useState<ColorName[]>([]);
  const [lastMatchedColor, setLastMatchedColor] = useState<ColorName | null>(
    null,
  );
  const [message, setMessage] = useState<Message | null>(null);
  const [levelComplete, setLevelComplete] = useState(false);
  const [progressLoaded, setProgressLoaded] = useState(false);
  /** Wrong pairs since the last match; after two, the selected tile's partner shines. */
  const [misses, setMisses] = useState(0);
  /** The two tiles of a wrong pair, shaken for a moment. */
  const [wrongIds, setWrongIds] = useState<number[]>([]);
  const wrongTimer = useRef<number | undefined>(undefined);
  const [look, setLook] = useState<Look>(FIRST_LOOK);
  /** Petals of the celebration that plays right after a level is finished. */
  const [petals, setPetals] = useState<Petal[] | null>(null);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const completionRef = useRef<HTMLDivElement>(null);

  const activeColors = activeColorsForLevel(level);
  const levelGoal = activeColors.length;
  const isLastLevel = level === MAX_LEVEL;
  const completedLevels = level - 1 + (levelComplete ? 1 : 0);
  const selectedTile = board.find((tile) => tile?.id === selectedId);
  const hintTile =
    selectedTile && showsHint(misses)
      ? board.find(
          (tile) =>
            tile?.color === selectedTile.color &&
            tile.representation !== selectedTile.representation,
        )
      : undefined;

  useEffect(
    () => () => {
      window.clearTimeout(wrongTimer.current);
      window.clearTimeout(celebrationTimer.current);
    },
    [],
  );

  function celebrate(colors: ColorName[]): void {
    setPetals(makePetals(colors));
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(
      () => setPetals(null),
      CELEBRATION_MS,
    );
  }

  function stopCelebrating(): void {
    window.clearTimeout(celebrationTimer.current);
    setPetals(null);
  }

  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState;
      if (saved) {
        const isComplete =
          saved.matchedColors.length ===
          activeColorsForLevel(saved.level).length;
        setLevel(saved.level);
        setBoard(createBoard(saved.level));
        setMatchedColors(saved.matchedColors);
        setLevelComplete(isComplete);
        setMessage(MSG_RESTORED);
      }
      setLook(randomLook());
      setProgressLoaded(true);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  // On a phone the finished-level panel is below the board, under the sticky stats bar:
  // bring it into view.
  useEffect(() => {
    if (!levelComplete) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    completionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [levelComplete]);

  useEffect(() => {
    pingLessonOpen();
  }, []);

  function selectTile(tile: Tile): void {
    if (levelComplete) return;
    setLastMatchedColor(null);

    if (matchedColors.includes(tile.color)) return;
    if (tile.representation === 'word') speak(tile.word);

    if (selectedId === tile.id) {
      setSelectedId(null);
      // setMessage('Selection cleared. Choose a pair to match.');
      return;
    }

    if (selectedId === null || !selectedTile) {
      setSelectedId(tile.id);
      // setMessage('Tile selected. Find its match.');
      return;
    }

    if (
      selectedTile.color === tile.color &&
      selectedTile.representation !== tile.representation
    ) {
      const nextMatchedColors = [...matchedColors, tile.color];
      save({ level, matchedColors: nextMatchedColors });
      const isLevelComplete = nextMatchedColors.length === activeColors.length;
      recordAnswer(true);
      setMatchedColors(nextMatchedColors);
      setLastMatchedColor(tile.color);
      setSelectedId(null);
      setMisses(0);
      playMatchSound(isLevelComplete);
      speak(colorWord(tile.color));
      setMessage({
        en: `${colorWord(tile.color)}!`,
        th: `สี${COLOR_THAI[tile.color]}`,
      });
      if (isLevelComplete) {
        setLevelComplete(true);
        celebrate(activeColors);
      }
    } else {
      recordAnswer(false);
      setWrongIds([selectedTile.id, tile.id]);
      window.clearTimeout(wrongTimer.current);
      wrongTimer.current = window.setTimeout(() => setWrongIds([]), 450);
      setMisses((count) => count + 1);
      setSelectedId(tile.id);
      setMessage({ en: 'Not a pair. Try again!', th: 'ยังไม่ใช่คู่กัน ลองอีกครั้ง' });
    }
  }

  function growGarden(): void {
    stopCelebrating();
    const nextLevel = level + 1;
    save({ level: nextLevel, matchedColors: [] });
    setLevel(nextLevel);
    setBoard(createBoard(nextLevel));
    setLook(randomLook(look));
    setSelectedId(null);
    setMatchedColors([]);
    setLastMatchedColor(null);
    setMessage(MSG_NEW_LEVEL);
    setLevelComplete(false);
    setMisses(0);
  }

  function resetBoard(): void {
    stopCelebrating();
    save({ level, matchedColors: [] });
    setBoard(createBoard(level));
    setLook(randomLook(look));
    setSelectedId(null);
    setMatchedColors([]);
    setLastMatchedColor(null);
    setMessage(null);
    setLevelComplete(false);
    setMisses(0);
  }

  if (!progressLoaded) return <LessonStateLoading error={loadError} />;

  return (
    <main className={styles.page} data-level={level}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/chiang-mai" className={lessonHeaderStyles.back}>
          <Image
            src="/assets/tinified/back.png"
            alt="Back"
            width={34}
            height={34}
          />
        </Link>
        <h1 className={styles.headerTitle} id="game-title">
          Color Merge Garden
        </h1>
        <MusicToggle />
      </header>
      {levelComplete && isLastLevel && <UnlockToast />}
      {petals && (
        <div className={styles.celebration} aria-hidden="true">
          <div className={styles.burst}>
            <div className={styles.rays} />
            <p className={styles.burstText}>
              {isLastLevel ? 'Garden complete!' : 'Garden grown!'}
              <span lang="th">
                {isLastLevel ? 'สวนเสร็จสมบูรณ์!' : 'สวนเติบโตแล้ว!'}
              </span>
            </p>
          </div>
          {petals.map((petal, index) => (
            <span
              key={index}
              className={
                petal.flower ? styles.fallingFlower : styles.fallingPetal
              }
              data-color={petal.color}
              style={
                {
                  left: `${petal.left}%`,
                  width: petal.size,
                  height: petal.size,
                  fontSize: petal.size * 1.4,
                  animationDelay: `${petal.delay}s`,
                  animationDuration: `${petal.duration}s`,
                  '--spin': `${petal.spin}deg`,
                  '--drift': `${petal.drift}px`,
                } as CSSProperties
              }
            >
              {petal.flower}
            </span>
          ))}
        </div>
      )}

      <section className={styles.game} aria-labelledby="game-title">
        {saveError && <LessonStateSaveError retry={retry} />}
        <div className={styles.heading}>
          <p className={styles.instructions}>
            Match each color word to its solid color tile. No penalty for a
            miss.
          </p>
          <p className={styles.instructions} lang="th">
            จับคู่คำศัพท์สีกับช่องสีที่ตรงกัน ถ้าจับผิดไม่เสียคะแนน
          </p>
        </div>

        <div className={styles.scoreRow}>
          <div className={styles.levelLabel}>
            <span className={styles.levelNumber}>
              {String(level).padStart(2, '0')}
            </span>
            <span>
              GARDEN LEVEL
              <br />
              <span lang="th">ระดับสวน</span>
            </span>
          </div>
          <div
            className={styles.levelDots}
            role="img"
            aria-label={`Levels completed: ${completedLevels} of ${MAX_LEVEL}`}
          >
            {Array.from({ length: MAX_LEVEL }, (_, index) => (
              <span
                key={index}
                className={`${styles.levelDot} ${index < completedLevels ? styles.levelDotDone : ''} ${index === level - 1 ? styles.levelDotCurrent : ''}`}
              />
            ))}
          </div>
        </div>

        <div
          className={styles.petals}
          role="img"
          aria-label={`${matchedColors.length} of ${levelGoal} pairs found`}
        >
          {activeColors.map((color) => {
            const found = matchedColors.includes(color);
            return (
              <span
                key={color}
                className={`${styles.petal} ${found ? styles.petalFound : ''}`}
                data-color={found ? color : undefined}
              />
            );
          })}
        </div>

        <p className={styles.selectionHint} aria-live="polite">
          {hintTile ? (
            HINT_TEXT
          ) : (
            <>
              {message?.en ??
                `Find all ${levelGoal} color pairs to grow the garden.`}
              <br />
              <span lang="th">
                {message?.th ?? `หาคู่สีให้ครบทั้ง ${levelGoal} คู่เพื่อทำให้สวนเติบโต`}
              </span>
            </>
          )}
        </p>

        <div className={styles.bed}>
          <span
            className={styles.visitor}
            data-flies={
              look.visitor === '🐝' || look.visitor === '🦋' ? '' : undefined
            }
            aria-hidden="true"
          >
            {look.visitor}
          </span>
          <div
            className={`${styles.board} ${level === 1 ? styles.openingBoard : ''} ${petals ? styles.celebrating : ''}`}
            data-bed={BEDS[(level - 1) % BEDS.length]}
            data-label={look.label}
            data-paint={look.paint}
            role="group"
            aria-label={`Color matching board, ${board.length} cells`}
          >
            {board.map((tile, index) => {
              if (!tile) {
                return (
                  <div
                    key={index}
                    className={`${styles.cell} ${styles.emptyCell}`}
                    aria-hidden="true"
                  />
                );
              }

              if (matchedColors.includes(tile.color)) {
                return (
                  <div
                    key={index}
                    className={`${styles.cell} ${styles.emptyCell} ${styles.gardenCell} ${lastMatchedColor === tile.color ? styles.matchedCell : ''}`}
                    data-color={tile.color}
                    data-level={level}
                    style={{ '--wave': index } as CSSProperties}
                    aria-hidden="true"
                  />
                );
              }

              const isSelected = selectedId === tile.id;
              const cellLabel =
                tile.representation === 'swatch'
                  ? `${tile.color} color tile`
                  : `${tile.word} color word`;

              return (
                <button
                  key={index}
                  type="button"
                  className={`${styles.cell} ${tile.representation === 'swatch' ? styles.swatchCell : styles.wordCell} ${isSelected ? styles.selected : ''} ${wrongIds.includes(tile.id) ? styles.wrong : ''} ${hintTile?.id === tile.id ? `${styles.hinted} ${hintStyles.shine}` : ''}`}
                  data-color={tile.color}
                  aria-label={`${cellLabel}${isSelected ? ', selected' : ''}`}
                  aria-pressed={isSelected}
                  onClick={() => selectTile(tile)}
                >
                  {tile.representation === 'word' && (
                    <span className={styles.word}>{tile.word}</span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {levelComplete ? (
          <div ref={completionRef} className={styles.completion} role="status">
            {isLastLevel ? (
              <>
                <p>
                  Lesson complete! You matched every color.
                  <br />
                  <span lang="th">จบบทเรียนแล้ว! คุณจับคู่ครบทุกสี</span>
                </p>
                <Link href="/zones/chiang-mai" className={styles.mergeButton}>
                  Back to lessons / <span lang="th">กลับไปหน้าบทเรียน</span>
                </Link>
              </>
            ) : (
              <>
                <p>
                  Garden grown. You matched every color.
                  <br />
                  <span lang="th">สวนเติบโตแล้ว คุณจับคู่ครบทุกสี</span>
                </p>
                <button
                  className={styles.mergeButton}
                  type="button"
                  onClick={growGarden}
                >
                  Grow the garden / <span lang="th">ทำให้สวนเติบโต</span>{' '}
                  <span aria-hidden="true">→</span>
                </button>
              </>
            )}
          </div>
        ) : (
          <div className={styles.actions}>
            <button
              className={styles.resetButton}
              type="button"
              onClick={resetBoard}
            >
              New board / <span lang="th">เริ่มกระดานใหม่</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default function ColorMergeGarden() {
  return (
    <>
      <ColorMergeGardenContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
