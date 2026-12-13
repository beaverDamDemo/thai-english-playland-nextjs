'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import MusicToggle from '../../../_components/MusicToggle';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import Monster, { type MonsterAction } from './Monster';
import styles from './MonsterBody.module.css';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import {
  COUNT_PARTS,
  LEVELS,
  MAX_COUNT,
  PART_INFO,
  ROUNDS_PER_LEVEL,
  configDescription,
  countToConfigKey,
  makeRounds,
  type CountPart,
  type MonsterConfig,
  type PartId,
  type Rounds,
} from './body';

type Message = { text: string; ok: boolean };

const EMPTY_BUILD: MonsterConfig = {
  eyes: 0,
  ears: 0,
  arms: 0,
  legs: 0,
  nose: true,
};

/** What the monster says when that part moves. */
const REACTION: Record<MonsterAction['kind'], string> = {
  eye: 'Blink!',
  ear: 'Wiggle!',
  nose: 'Achoo!',
  mouth: 'Yum yum!',
  arm: 'Hello!',
  leg: 'Jump!',
  wrong: 'Hee hee!',
  dance: 'Yay!',
};

/** Time for a part's own move before the monster dances. */
const DANCE_DELAY_MS = 750;

function MonsterBodyContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('body-parts');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [rounds, setRounds] = useState<Rounds | null>(null);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [roundIndex, setRoundIndex] = useState(0);
  const [step, setStep] = useState(0);
  const [built, setBuilt] = useState<MonsterConfig>(EMPTY_BUILD);
  const [picked, setPicked] = useState<number | null>(null);
  /** Wrong taps on the current Touch part or Match question (2 → the answer shines). */
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState<Message | null>(null);
  // What the big monster is doing, and what a Match card's monster is doing.
  const [action, setAction] = useState<MonsterAction | null>(null);
  const [cardAction, setCardAction] = useState<{ index: number; action: MonsterAction } | null>(null);
  const [bubble, setBubble] = useState<{ text: string; id: number } | null>(null);
  const actionIdRef = useRef(0);
  const danceTimerRef = useRef<number | undefined>(undefined);
  // Said before the next instruction, e.g. "Nose!" after a right tap.
  const praiseRef = useRef<string | null>(null);

  useEffect(() => {
    pingLessonOpen('starter');
    return () => window.clearTimeout(danceTimerRef.current);
  }, []);

  // Rounds are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      setLevelIndex(firstOpen === -1 ? 0 : firstOpen);
      setRounds(makeRounds());
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  const touchRound = rounds?.touch[roundIndex];
  const buildRound = rounds?.build[roundIndex];
  const pickRound = rounds?.pick[roundIndex];

  let english = '';
  let thai = '';
  let roundComplete = false;
  if (touchRound && buildRound && pickRound) {
    if (levelIndex === 0) {
      const part = touchRound.parts[Math.min(step, touchRound.parts.length - 1)];
      english = `Touch the monster's ${PART_INFO[part].singular}.`;
      thai = `แตะ${PART_INFO[part].thai}ของมอนสเตอร์`;
      roundComplete = step >= touchRound.parts.length;
    } else if (levelIndex === 1) {
      const description = configDescription(buildRound.target, COUNT_PARTS);
      english = `${description.en} Build it!`;
      thai = description.th;
      roundComplete = COUNT_PARTS.every(
        (part) => built[countToConfigKey(part)] === buildRound.target[countToConfigKey(part)],
      );
    } else {
      const description = configDescription(pickRound.options[pickRound.answer], pickRound.mentioned);
      english = `Which monster? ${description.en.replace('This monster has', 'It has')}`;
      thai = description.th;
      roundComplete = picked === pickRound.answer;
    }
  }

  const isLastRound = roundIndex === ROUNDS_PER_LEVEL - 1;
  const lessonComplete = roundComplete && isLastRound && finishedLevels.every(Boolean);

  useEffect(() => {
    if (!english) return;
    speak(praiseRef.current ? [praiseRef.current, english] : english);
    praiseRef.current = null;
  }, [english]);

  useEffect(() => {
    if (levelIndex === 1 && roundComplete) recordAnswer('starter', true);
  }, [levelIndex, roundComplete]);

  // A level is saved as finished when its last round is done.
  useEffect(() => {
    if (!roundComplete || !isLastRound) return;
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }, [roundComplete, isLastRound, levelIndex, save]);

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 2500);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  function nextAction(kind: MonsterAction['kind']): MonsterAction {
    actionIdRef.current += 1;
    return { kind, id: actionIdRef.current };
  }

  function react(kind: MonsterAction['kind']): void {
    const next = nextAction(kind);
    setAction(next);
    setBubble({ text: REACTION[kind], id: next.id });
  }

  function celebrate(): void {
    window.clearTimeout(danceTimerRef.current);
    danceTimerRef.current = window.setTimeout(() => react('dance'), DANCE_DELAY_MS);
  }

  function resetRound(): void {
    window.clearTimeout(danceTimerRef.current);
    setStep(0);
    setBuilt(EMPTY_BUILD);
    setPicked(null);
    setMisses(0);
    setMessage(null);
    setAction(null);
    setCardAction(null);
    setBubble(null);
  }

  function handleTouch(part: PartId): void {
    if (!touchRound || roundComplete) return;
    if (part !== touchRound.parts[step]) {
      recordAnswer('starter', false);
      setMisses((value) => value + 1);
      react('wrong');
      setMessage({ text: 'Try again. · ลองอีกครั้ง', ok: false });
      return;
    }
    recordAnswer('starter', true);
    react(part);
    setMisses(0);
    setMessage(null);
    const word = `${PART_INFO[part].singular}!`;
    if (step + 1 === touchRound.parts.length) {
      speak([word, 'Great job!']);
      celebrate();
    } else {
      praiseRef.current = word;
    }
    setStep(step + 1);
  }

  function changeCount(part: CountPart, delta: number): void {
    if (!buildRound || roundComplete) return;
    const key = countToConfigKey(part);
    const count = Math.min(MAX_COUNT[part], Math.max(0, (built[key] as number) + delta));
    if (count === built[key]) return;
    const next = { ...built, [key]: count };
    setBuilt(next);
    setMessage(null);
    if (delta > 0) react(part);
    const done = COUNT_PARTS.every(
      (item) => next[countToConfigKey(item)] === buildRound.target[countToConfigKey(item)],
    );
    if (done) {
      speak('Great job!');
      celebrate();
    }
  }

  function handlePick(index: number): void {
    if (!pickRound || roundComplete) return;
    if (index === pickRound.answer) {
      recordAnswer('starter', true);
      setPicked(index);
      setMessage(null);
      setCardAction({ index, action: nextAction('dance') });
      speak('Great job!');
    } else {
      recordAnswer('starter', false);
      setMisses((value) => value + 1);
      setCardAction({ index, action: nextAction('wrong') });
      setMessage({ text: 'Count again. · นับอีกครั้ง', ok: false });
    }
  }

  function startLevel(index: number): void {
    resetRound();
    setLevelIndex(index);
    setRoundIndex(0);
    setRounds(makeRounds());
  }

  function nextRound(): void {
    if (isLastRound) {
      // On to the next level that isn't finished yet (or simply the next one).
      const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
      const open = order.find((index) => !finishedLevelsRef.current[index]);
      startLevel(open ?? (levelIndex + 1) % LEVELS.length);
      return;
    }
    resetRound();
    setRoundIndex((value) => value + 1);
  }

  if (!progressLoaded || !touchRound || !buildRound || !pickRound) {
    return <LessonStateLoading error={loadError} />;
  }

  const hint = showsHint(misses) && !roundComplete;
  const status = roundComplete
    ? 'Great job! · เก่งมาก!'
    : hint
      ? HINT_TEXT
      : message
        ? message.text
        : '';
  const completedLevels = finishedLevels.filter(Boolean).length;
  const look = levelIndex === 0 ? touchRound.look : buildRound.look;

  return (
    <main className={styles.page}>
      <header className={lessonHeaderStyles.header} data-game="starter">
        <Link href="/zones/starter" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Body Builder</h1>
        <span className={styles.lessonTag}>
          LEVEL {levelIndex + 1}/{LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}

      <section className={styles.workspace} aria-label="Body builder game">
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
                    <span>
                      {item.title} · <span lang="th">{item.titleTh}</span>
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

            <div className={styles.heading}>
              <h2 className={styles.instruction}>{english}</h2>
              <p className={styles.instructionThai} lang="th">
                {thai}
              </p>
              <p
                className={`${styles.status} ${message && !message.ok && !hint && !roundComplete ? styles.statusError : ''}`}
                aria-live="polite"
              >
                {status}
              </p>
            </div>

            {levelIndex < 2 ? (
              <div className={styles.stage}>
                <Monster
                  key={`${levelIndex}-${roundIndex}`}
                  className={styles.monster}
                  config={levelIndex === 0 ? touchRound.config : built}
                  look={look}
                  action={action}
                  onPartClick={levelIndex === 0 ? handleTouch : undefined}
                  hintPart={levelIndex === 0 && hint ? touchRound.parts[step] : undefined}
                />
                {bubble ? (
                  <span key={bubble.id} className={styles.bubble} aria-hidden="true">
                    {bubble.text}
                  </span>
                ) : null}
              </div>
            ) : (
              <div className={styles.options}>
                {pickRound.options.map((option, index) => (
                  <button
                    className={`${styles.option} ${picked === index ? styles.optionRight : ''} ${
                      hint && index === pickRound.answer ? hintStyles.shine : ''
                    }`}
                    key={`${roundIndex}-${index}`}
                    type="button"
                    aria-label={`Monster ${index + 1}`}
                    onClick={() => handlePick(index)}
                  >
                    <Monster
                      className={styles.optionMonster}
                      config={option}
                      look={pickRound.look}
                      action={cardAction?.index === index ? cardAction.action : null}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <aside className={styles.toolPanel} aria-label="Controls">
            {levelIndex === 1 ? (
              <>
                <h2 className={styles.panelTitle}>
                  Parts · <span lang="th">ส่วนต่างๆ</span>
                </h2>
                <ul className={styles.steppers}>
                  {COUNT_PARTS.map((part) => (
                    <li className={styles.stepper} key={part}>
                      <span className={styles.stepperName}>
                        {PART_INFO[part].plural}
                        <span lang="th" className={styles.stepperThai}>
                          {PART_INFO[part].thai}
                        </span>
                      </span>
                      <span className={styles.stepControls}>
                        <button
                          className={styles.stepButton}
                          type="button"
                          aria-label={`Fewer ${PART_INFO[part].plural}`}
                          onClick={() => changeCount(part, -1)}
                        >
                          −
                        </button>
                        <span className={styles.stepCount}>{built[countToConfigKey(part)] as number}</span>
                        <button
                          className={styles.stepButton}
                          type="button"
                          aria-label={`More ${PART_INFO[part].plural}`}
                          onClick={() => changeCount(part, 1)}
                        >
                          +
                        </button>
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            ) : (
              <h2 className={styles.panelTitle}>
                {levelIndex === 0 ? (
                  <>
                    Touch the body part · <span lang="th">แตะส่วนของร่างกาย</span>
                  </>
                ) : (
                  <>
                    Pick the monster · <span lang="th">เลือกมอนสเตอร์</span>
                  </>
                )}
              </h2>
            )}
            <button className={styles.hearButton} type="button" onClick={() => speak(english)}>
              <span>🔊 Hear it again</span>
              <span lang="th" className={styles.thLine}>
                ฟังอีกครั้ง
              </span>
            </button>
            {roundComplete && !lessonComplete ? (
              <button className={styles.nextButton} type="button" onClick={nextRound}>
                {isLastRound ? 'Next level · ด่านต่อไป' : 'Next · ต่อไป'} →
              </button>
            ) : null}
            {lessonComplete ? (
              <Link href="/zones/starter" className={styles.nextButton}>
                All done! · กลับไปหน้าบทเรียน
              </Link>
            ) : null}
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function MonsterBody() {
  return (
    <>
      <MonsterBodyContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
