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
import Room from './Room';
import styles from './CheekyMonkey.module.css';
import {
  LEVELS,
  OBJECTS,
  PREPS,
  answerSentence,
  answerThai,
  clue,
  clueThai,
  makeGame,
  placeText,
  shuffle,
  spotKey,
  spotsOf,
  type Game,
  type Prep,
  type Spot,
} from './places';

type Line = { en: string; th: string };
type Message = Line & { ok: boolean };
/** Each round: a picture question wins a search, then the clue says where to look. */
type Phase = 'question' | 'search';

/** Page colours (Beach Talk's), random for every level played. */
const PALETTES = ['morning', 'sunset', 'pier', 'night', 'cafe'];
type Look = { palette: string; walls: number[] };

function randomLook(previous: Look | null): Look {
  return {
    palette: shuffle(PALETTES.filter((palette) => palette !== previous?.palette))[0],
    walls: shuffle([0, 1, 2, 3, 4, 5]),
  };
}

const AFTER_ANSWER_MS = 2200;
const AFTER_FOUND_MS = 2800;
const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Line = { en: HINT_EN, th: HINT_TH };
const PROMPTS: Record<Phase, Line> = {
  question: { en: 'Choose the word to win a search.', th: 'เลือกคำให้ถูก แล้วได้ค้นหา 1 ครั้ง' },
  search: { en: 'Read the clue. Tap the right place.', th: 'อ่านคำใบ้ แล้วแตะที่ซ่อนให้ถูก' },
};

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🍌', '🐒', '⭐', '🥥', '🌺'];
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

function CheekyMonkeyContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('place-prepositions');
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [game, setGame] = useState<Game | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  /** The question is answered, or the thing is found. */
  const [solved, setSolved] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps in this phase; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  const [wrongChoice, setWrongChoice] = useState<Prep | null>(null);
  /** Wrong hiding places already opened in this search. */
  const [opened, setOpened] = useState<string[]>([]);
  const [message, setMessage] = useState<Message | null>(null);
  const [firstTry, setFirstTry] = useState(0);
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const timers = useRef<number[]>([]);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  function later(fn: () => void, ms: number): void {
    timers.current.push(window.setTimeout(fn, ms));
  }

  useEffect(() => {
    pingLessonOpen();
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      stopSpeaking();
    };
  }, []);

  function startPhase(nextPhase: Phase, index: number): void {
    setPhase(nextPhase);
    setRoundIndex(index);
    setSolved(false);
    setMisses(0);
    setWrongChoice(null);
    setOpened([]);
    setMessage(null);
  }

  function startLevel(index: number): void {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setDrops(null);
    setLevelIndex(index);
    setGame(makeGame(index));
    setLook(randomLook);
    setLevelDone(false);
    setFirstTry(0);
    startPhase('question', 0);
  }

  // The game is random, so it is made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      startLevel(firstOpen === -1 ? 0 : firstOpen);
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startLevel only uses setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  // On a phone the next button may sit low: bring it into view.
  useEffect(() => {
    if (!levelDone) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [levelDone]);

  const rounds = game?.rounds ?? [];
  const round = rounds[roundIndex];
  if (!game || !round || !look) return <LessonStateLoading error={loadError} />;

  const { question, target, thing } = round;
  const asking = phase === 'question';
  const outdoor = levelIndex === 2;
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !solved;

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
    if (misses === 0) setFirstTry((count) => count + 1);
    setSolved(true);
    setWrongChoice(null);
  }

  function markWrong(line: Line): void {
    if (misses === 0) recordAnswer(false);
    setMisses((count) => count + 1);
    setMessage({ ...line, ok: false });
  }

  function choose(prep: Prep): void {
    if (solved) return;
    if (prep !== question.prep) {
      markWrong({ en: `Not “${prep}”: ${PREPS[prep].en}.`, th: PREPS[prep].th });
      setWrongChoice(prep);
      later(() => setWrongChoice(null), 500);
      return;
    }
    markRight();
    setMessage({ en: `Yes! ${PREPS[prep].en}. You win a search!`, th: `ถูกต้อง! ${PREPS[prep].th}`, ok: true });
    later(() => startPhase('search', roundIndex), AFTER_ANSWER_MS);
  }

  function search(spot: Spot): void {
    if (solved || levelDone) return;
    const key = spotKey(spot);
    if (key !== spotKey(target)) {
      const surprise = round.surprises[key];
      markWrong({
        en: `Only ${surprise.en}! That is ${placeText(spot)}.`,
        th: `เจอแค่${surprise.th}! นั่นคือ ${placeText(spot)}`,
      });
      setOpened((keys) => [...keys, key]);
      return;
    }
    markRight();
    setMessage({ en: `You found your ${thing.en}!`, th: `เจอ${thing.th}แล้ว!`, ok: true });
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startPhase('question', roundIndex + 1);
    }, AFTER_FOUND_MS);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  function renderSearchSpot(spot: Spot) {
    const key = spotKey(spot);
    const isTarget = key === spotKey(target);
    const isFound = isTarget && solved;
    const isOpened = opened.includes(key);
    return (
      <button
        type="button"
        className={`${styles.spotButton} ${hint && isTarget ? hintStyles.shine : ''}`}
        aria-label={`Look ${placeText(spot)}`}
        disabled={solved || isOpened}
        onClick={() => search(spot)}
      >
        {isFound || isOpened ? (
          <span className={`${styles.opened} ${isFound ? styles.found : ''}`}>
            {isFound ? thing.emoji : round.surprises[key].emoji}
          </span>
        ) : (
          <span className={styles.mark}>?</span>
        )}
      </button>
    );
  }

  const status: Line = levelDone
    ? { en: `${firstTry} of ${rounds.length * 2} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length * 2}` }
    : hint
      ? HINT_LINE
      : message ?? PROMPTS[phase];
  const statusTone = levelDone || message?.ok ? shared.statusOk : message && !hint ? shared.statusError : '';
  const foundCount = roundIndex + (!asking && solved ? 1 : 0);
  // The Thai clue would give the answer away, so it only comes after a wrong tap.
  const showThai = solved || (!asking && misses > 0);

  return (
    <main className={shared.page} data-place={look.palette}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/phuket" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>Cheeky Monkey</h1>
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
              {lessonComplete ? 'You found everything!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'หาเจอครบทุกอย่างแล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={shared.workspace} aria-label="Cheeky monkey game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={shared.levels} aria-label={`Levels completed: ${finishedLevels.filter(Boolean).length} of ${LEVELS.length}`}>
          {LEVELS.map((level, index) => {
            const done = finishedLevels[index];
            const active = index === levelIndex;
            const label = (
              <>
                <span className={shared.levelNumber}>{done ? '✓' : index + 1}</span>
                <span className={shared.levelName}>
                  {level.title} <span lang="th">{level.titleTh}</span>
                </span>
              </>
            );
            return (
              <li
                key={level.title}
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
            Find · <span lang="th">ตามหา</span>
          </span>
          <span className={styles.bag} role="img" aria-label={`Found ${foundCount} of ${rounds.length}`}>
            {rounds.map((item, index) => (
              <span
                key={item.thing.en}
                className={`${styles.bagItem} ${index < foundCount ? styles.bagFound : index === roundIndex ? styles.bagCurrent : ''}`}
              >
                <span>{item.thing.emoji}</span>
              </span>
            ))}
          </span>
        </div>

        <div className={styles.talk}>
          <span key={`${phase}-${misses}-${solved}`} className={styles.monkey} aria-hidden="true">
            {solved ? '🐵' : misses > 0 ? '🙈' : asking ? '🐵' : '🙊'}
          </span>
          <div className={`${styles.bubble} ${solved ? styles.bubbleRight : ''}`}>
            <p className={styles.words}>
              {asking ? (
                <>
                  {question.who.en} is{' '}
                  <span className={`${styles.gap} ${solved ? styles.gapFilled : ''}`}>{solved ? question.prep : '?'}</span>{' '}
                  {OBJECTS[question.object].phrase}.
                </>
              ) : (
                clue(round)
              )}
              {showThai && <span lang="th">{asking ? answerThai(question) : clueThai(round)}</span>}
            </p>
            {/* Extra only: nothing is read aloud unless the learner asks for it. */}
            {(!asking || solved) && (
              <button
                type="button"
                className={styles.hear}
                aria-label="Hear it · ฟัง"
                onClick={() => speak(asking ? answerSentence(question) : clue(round))}
              >
                🔊
              </button>
            )}
          </div>
        </div>

        {asking ? (
          <div className={`${styles.house} ${styles.picture}`}>
            <Room
              object={question.object}
              outdoor={outdoor}
              wall={look.walls[4 + (roundIndex % 2)]}
              preps={[question.prep]}
              renderSpot={() => (
                <span className={styles.who} role="img" aria-label="Picture for the question">
                  {question.who.emoji}
                </span>
              )}
            />
          </div>
        ) : (
          <div className={styles.house}>
            {game.objects.map((object, index) => (
              <Room
                key={object}
                object={object}
                outdoor={outdoor}
                wall={look.walls[index]}
                preps={spotsOf(object, levelIndex).map((spot) => spot.prep)}
                renderSpot={(prep) => renderSearchSpot({ object, prep })}
              />
            ))}
          </div>
        )}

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
          asking && (
            <div className={styles.choices} role="group" aria-label="Choose the word">
              {question.options.map((prep) => (
                <button
                  key={prep}
                  type="button"
                  className={`${shared.choice} ${wrongChoice === prep ? shared.wiggle : ''} ${hint && prep === question.prep ? hintStyles.shine : ''}`}
                  disabled={solved}
                  onClick={() => choose(prep)}
                >
                  {prep}
                </button>
              ))}
            </div>
          )
        )}
      </section>
    </main>
  );
}

export default function CheekyMonkey() {
  return (
    <>
      <CheekyMonkeyContent />
      <GameStatsFooter game="pattaya" totalLessons={PHUKET_LESSON_COUNT} />
    </>
  );
}
