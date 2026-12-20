'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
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
import styles from './FamilyTree.module.css';
import {
  FAMILIES_PER_LEVEL,
  LEVELS,
  makeFamily,
  makeQuestions,
  placeOrder,
  shuffle,
  wordOf,
  type Family,
  type Person,
  type Question,
} from './family';

type Message = { text: string; ok: boolean };

/** Where the family is today: the background, its pictures and the tree's leaves. */
const SCENES = {
  garden: { name: "Grandma's Garden", thai: 'สวนของยาย', decor: ['🌸', '🦋', '🌼', '🐝', '🌷'] },
  songkran: { name: 'Songkran Day', thai: 'วันสงกรานต์', decor: ['💦', '🌺', '🪣', '💧', '☀️'] },
  yipeng: { name: 'Yi Peng Night', thai: 'คืนยี่เป็ง', decor: ['🏮', '✨', '🌕', '🪷', '⭐'] },
  farm: { name: 'Rice Farm', thai: 'บ้านไร่นา', decor: ['🌾', '🐓', '🐃', '☁️', '🌻'] },
} as const;
type SceneId = keyof typeof SCENES;
const SCENE_IDS = Object.keys(SCENES) as SceneId[];

type Decor = { emoji: string; left: number; top: number; size: number; delay: number };

function scatterDecor(scene: SceneId): Decor[] {
  const pictures = SCENES[scene].decor;
  return Array.from({ length: 9 }, (_, index) => ({
    emoji: pictures[index % pictures.length],
    left: 3 + Math.random() * 90,
    top: 4 + Math.random() * 86,
    size: 18 + Math.random() * 20,
    delay: Math.random() * 4,
  }));
}

type Look = { scene: SceneId; decor: Decor[] };

function randomLook(previous?: SceneId): Look {
  const choices = SCENE_IDS.filter((id) => id !== previous);
  const scene = choices[Math.floor(Math.random() * choices.length)];
  return { scene, decor: scatterDecor(scene) };
}

function isFemale(person: Person): boolean {
  return person.kind === 'woman' || person.kind === 'old-woman' || person.kind === 'girl';
}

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
const WRONG_MS = 600;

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

/** A card being dragged from the tray. */
type Drag = { id: Person['id']; startX: number; startY: number; dx: number; dy: number; moved: boolean };

function FamilyTreeContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('family-members');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [familyIndex, setFamilyIndex] = useState(0);
  const [family, setFamily] = useState<Family | null>(null);
  /** Place levels: who to put in the tree, in order, and the tray's own order. */
  const [order, setOrder] = useState<Person[]>([]);
  const [tray, setTray] = useState<Person[]>([]);
  /** Find level: the questions for this tree. */
  const [questions, setQuestions] = useState<Question[]>([]);
  const [step, setStep] = useState(0);
  /** People standing in the tree (place) or already found (find). */
  const [shown, setShown] = useState<Person['id'][]>([]);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState<Message | null>(null);
  const [wrongId, setWrongId] = useState<Person['id'] | null>(null);
  const [justPlaced, setJustPlaced] = useState<Person['id'] | null>(null);
  const [look, setLook] = useState<Look>({ scene: 'garden', decor: [] });
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const suppressClick = useRef(false);
  const treeRef = useRef<HTMLDivElement | null>(null);
  const wrongTimer = useRef<number | undefined>(undefined);
  const promptTimer = useRef<number | undefined>(undefined);
  const celebrationTimer = useRef<number | undefined>(undefined);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  const level = LEVELS[levelIndex];

  useEffect(() => {
    pingLessonOpen();
    return () => {
      window.clearTimeout(wrongTimer.current);
      window.clearTimeout(promptTimer.current);
      window.clearTimeout(celebrationTimer.current);
    };
  }, []);

  function promptFor(levelAt: number, placeList: Person[], asks: Question[], at: number): void {
    if (LEVELS[levelAt].mode === 'find') {
      const question = asks[at];
      if (question) speak(question.en);
      return;
    }
    const person = placeList[at];
    if (person) speak(`My ${wordOf(person).word}. Put ${isFemale(person) ? 'her' : 'him'} in the tree!`);
  }

  /** A new random family for the given level. */
  function startFamily(levelAt: number, index: number): void {
    const made = makeFamily(LEVELS[levelAt].tree);
    const placeList = LEVELS[levelAt].mode === 'place' ? placeOrder(made) : [];
    const asks = LEVELS[levelAt].mode === 'find' ? makeQuestions(made) : [];
    setFamilyIndex(index);
    setFamily(made);
    setOrder(placeList);
    setTray(shuffle(placeList));
    setQuestions(asks);
    setStep(0);
    setShown(LEVELS[levelAt].mode === 'place' ? made.preset : ['me']);
    setMisses(0);
    setMessage(null);
    setWrongId(null);
    setJustPlaced(null);
    setLook((previous) => randomLook(previous.scene));
    window.clearTimeout(promptTimer.current);
    promptFor(levelAt, placeList, asks, 0);
  }

  // Families are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      const start = firstOpen === -1 ? 0 : firstOpen;
      setLevelIndex(start);
      setProgressLoaded(true);
      startFamily(start, 0);
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startFamily only uses setters and refs.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  const total = level.mode === 'place' ? order.length : questions.length;
  const familyComplete = family !== null && total > 0 && step >= total;
  const isLastFamily = familyIndex === FAMILIES_PER_LEVEL - 1;
  const levelComplete = familyComplete && isLastFamily;
  const lessonComplete = levelComplete && finishedLevels.every(Boolean);
  const target: Person | undefined =
    level.mode === 'place'
      ? order[step]
      : family?.people.find((entry) => entry.id === questions[step]?.answer);
  const hinting = showsHint(misses) && !familyComplete && target !== undefined;

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 3000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button sits below the tree: bring it into view.
  useEffect(() => {
    if (!familyComplete) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [familyComplete]);

  function celebrate(): void {
    const emojis = family ? family.people.map((entry) => entry.emoji) : ['👪'];
    setDrops(makeDrops([...emojis, '❤️', '🌳']));
    window.clearTimeout(celebrationTimer.current);
    celebrationTimer.current = window.setTimeout(() => setDrops(null), CELEBRATION_MS);
  }

  function stopCelebrating(): void {
    window.clearTimeout(celebrationTimer.current);
    setDrops(null);
  }

  /** A level is saved as finished when its last family is done. */
  function finishLevel(): void {
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }

  function showWrong(person: Person): void {
    window.clearTimeout(wrongTimer.current);
    setWrongId(person.id);
    wrongTimer.current = window.setTimeout(() => setWrongId(null), WRONG_MS);
  }

  function advance(person: Person): void {
    const nextStep = step + 1;
    const done = nextStep >= total;
    setShown((current) => (current.includes(person.id) ? current : [...current, person.id]));
    setJustPlaced(person.id);
    setStep(nextStep);
    setMisses(0);
    const { word, thai } = wordOf(person);
    if (done) {
      setMessage({ text: 'Family photo! 📸 · ถ่ายรูปครอบครัว!', ok: true });
      speak(`My ${word}! Great job! Say cheese!`);
      if (isLastFamily) {
        finishLevel();
        celebrate();
      }
      return;
    }
    setMessage({ text: `✓ my ${word} · ${thai}`, ok: true });
    speak(`My ${word}!`);
    window.clearTimeout(promptTimer.current);
    promptTimer.current = window.setTimeout(
      () => promptFor(levelIndex, order, questions, nextStep),
      900,
    );
  }

  /** Place levels: a card from the tray was chosen. */
  function choose(person: Person): void {
    if (familyComplete || !target) return;
    if (person.id === target.id) {
      recordAnswer(true);
      advance(person);
      return;
    }
    recordAnswer(false);
    setMisses((count) => count + 1);
    showWrong(person);
    const wrong = wordOf(person);
    const right = wordOf(target);
    setMessage({
      text: `✗ That's my ${wrong.word}. Find my ${right.word}! · นั่นคือ${wrong.thai} หา${right.thai}`,
      ok: false,
    });
    speak(`That's my ${wrong.word}. Find my ${right.word}!`);
  }

  /** Find level: a person in the tree was tapped. */
  function tap(person: Person): void {
    if (level.mode !== 'find' || familyComplete || !target) return;
    if (person.id === target.id) {
      recordAnswer(true);
      advance(person);
      return;
    }
    recordAnswer(false);
    setMisses((count) => count + 1);
    showWrong(person);
    if (person.id === 'me') {
      setMessage({ text: "✗ That's me! · นั่นคือฉันเอง", ok: false });
      speak("That's me!");
      return;
    }
    const wrong = wordOf(person);
    setMessage({ text: `✗ That's my ${wrong.word}. · นั่นคือ${wrong.thai}`, ok: false });
    speak(`That's my ${wrong.word}.`);
  }

  function sayAgain(): void {
    promptFor(levelIndex, order, questions, step);
  }

  // Dragging a tray card into the tree. A short move is a tap.
  function onCardDown(event: PointerEvent<HTMLButtonElement>, person: Person): void {
    if (familyComplete || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDrag({ id: person.id, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, moved: false });
  }

  function onCardMove(event: PointerEvent<HTMLButtonElement>): void {
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    const moved = drag.moved || Math.hypot(dx, dy) > 10;
    setDrag({ ...drag, dx, dy, moved });
  }

  function onCardUp(event: PointerEvent<HTMLButtonElement>, person: Person): void {
    if (!drag) return;
    const wasDragged = drag.moved;
    setDrag(null);
    if (!wasDragged) return;
    suppressClick.current = true;
    const box = treeRef.current?.getBoundingClientRect();
    const inTree =
      box !== undefined &&
      event.clientX >= box.left &&
      event.clientX <= box.right &&
      event.clientY >= box.top &&
      event.clientY <= box.bottom;
    if (inTree) choose(person);
  }

  function onCardClick(person: Person): void {
    if (suppressClick.current) {
      suppressClick.current = false;
      return;
    }
    choose(person);
  }

  function startLevel(index: number): void {
    stopCelebrating();
    setLevelIndex(index);
    startFamily(index, 0);
  }

  function nextFamily(): void {
    if (isLastFamily) {
      // On to the next level that isn't finished yet (or simply the next one).
      const orderOfLevels = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
      const openLevel = orderOfLevels.find((index) => !finishedLevelsRef.current[index]);
      startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
      return;
    }
    startFamily(levelIndex, familyIndex + 1);
  }

  if (!progressLoaded || !family) return <LessonStateLoading error={loadError} />;

  const scene = SCENES[look.scene];
  const completedLevels = finishedLevels.filter(Boolean).length;
  const question = questions[step];
  const placed = order.slice(0, step).map((entry) => entry.id);

  let banner: { small: string; big: string; thai: string };
  if (familyComplete) {
    banner = { small: 'Everyone is here!', big: 'Family photo! 📸', thai: 'ครอบครัวครบแล้ว!' };
  } else if (level.mode === 'find' && question) {
    banner = { small: 'Tap the person · แตะที่คนนั้น', big: question.en, thai: question.th };
  } else if (target) {
    const { word, thai } = wordOf(target);
    banner = {
      small: `Put ${isFemale(target) ? 'her' : 'him'} in the tree · วางในต้นไม้`,
      big: `my ${word}`,
      thai,
    };
  } else {
    banner = { small: '', big: '', thai: '' };
  }

  const status = hinting
    ? HINT_TEXT
    : message
      ? message.text
      : level.mode === 'find'
        ? 'Who is it? Tap them in the tree. · แตะคนในต้นไม้'
        : 'Tap or drag the right person. · แตะหรือลากคนที่ถูก';

  return (
    <main className={styles.page} data-scene={look.scene}>
      <div className={styles.scene} aria-hidden="true">
        {look.decor.map((item, index) => (
          <span
            key={index}
            className={styles.decor}
            style={{
              left: `${item.left}%`,
              top: `${item.top}%`,
              fontSize: item.size,
              animationDelay: `${item.delay}s`,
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
        <h1 className={styles.headerTitle}>Family Tree</h1>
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
              {lessonComplete ? 'You know your family!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'รู้จักครอบครัวครบแล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={styles.workspace} aria-label="Family tree game">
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
          <span key={look.scene} className={styles.sign}>
            {scene.name} · <span lang="th">{scene.thai}</span>
          </span>
          <div
            className={styles.familyDots}
            role="img"
            aria-label={`Family ${familyIndex + 1} of ${FAMILIES_PER_LEVEL}`}
          >
            {Array.from({ length: FAMILIES_PER_LEVEL }, (_, index) => (
              <span
                key={index}
                className={`${styles.familyDot} ${index < familyIndex || (index === familyIndex && familyComplete) ? styles.familyDotDone : ''} ${index === familyIndex ? styles.familyDotCurrent : ''}`}
              />
            ))}
          </div>
          <span className={styles.chip} aria-label={`Done: ${Math.min(step, total)} of ${total}`}>
            {level.mode === 'find' ? '🔎' : '🌳'} {Math.min(step, total)}/{total}
          </span>
        </div>

        <div key={`${levelIndex}-${familyIndex}-${step}`} className={styles.banner} aria-live="polite">
          <span className={styles.bannerSmall}>{banner.small}</span>
          <span className={styles.bannerBig}>{banner.big}</span>
          <span className={styles.bannerThai} lang="th">
            {banner.thai}
          </span>
          {!familyComplete && (
            <button className={styles.sayButton} type="button" onClick={sayAgain} aria-label="Hear it again">
              🔊
            </button>
          )}
        </div>

        <p
          className={`${styles.status} ${message && !message.ok && !hinting ? styles.statusError : ''} ${message?.ok ? styles.statusOk : ''}`}
        >
          {status}
        </p>

        <div
          ref={treeRef}
          key={`tree-${levelIndex}-${familyIndex}`}
          className={`${styles.tree} ${familyComplete ? styles.treeDone : ''} ${drag?.moved ? styles.treeDropping : ''}`}
          data-tree={level.tree}
        >
          <span className={styles.trunk} aria-hidden="true" />
          <svg className={styles.lines} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
            {family.lines.map((line, index) => (
              <line
                key={index}
                x1={line.x1}
                y1={line.y1}
                x2={line.x2}
                y2={line.y2}
                className={line.marriage ? styles.marriage : styles.branch}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {family.lines
            .filter((line) => line.marriage)
            .map((line, index) => (
              <span
                key={index}
                className={styles.heart}
                style={{ left: `${(line.x1 + line.x2) / 2}%`, top: `${line.y1}%` }}
                aria-hidden="true"
              >
                ❤️
              </span>
            ))}
          {family.people.map((person, index) => {
            const isShown = shown.includes(person.id);
            const isTarget = target?.id === person.id;
            const showsFace = level.mode === 'find' || isShown;
            const showsTag = isShown;
            const { word, thai } = wordOf(person);
            const className = [
              styles.person,
              showsFace ? styles.personFilled : styles.personEmpty,
              level.mode === 'place' && isTarget && !familyComplete ? styles.personTarget : '',
              wrongId === person.id && level.mode === 'find' ? styles.personWrong : '',
              justPlaced === person.id ? styles.personPop : '',
              level.mode === 'find' && hinting && isTarget ? hintStyles.shine : '',
              person.id === 'me' ? styles.personMe : '',
            ].join(' ');
            const style = {
              left: `${person.x}%`,
              top: `${person.y}%`,
              '--frame': person.frame,
              '--hop': `${index * 70}ms`,
            } as CSSProperties;
            const inner = (
              <>
                <span className={styles.face} aria-hidden="true">
                  {showsFace ? person.emoji : isTarget && level.mode === 'place' && !familyComplete ? '?' : ''}
                </span>
                {showsTag && (
                  <span className={styles.tag}>
                    {word}
                    <span lang="th">{thai}</span>
                  </span>
                )}
              </>
            );
            if (level.mode === 'find') {
              return (
                <button
                  key={person.id}
                  type="button"
                  className={className}
                  style={style}
                  onClick={() => tap(person)}
                  disabled={familyComplete}
                  aria-label={showsTag ? `${word}` : 'A person in the family'}
                >
                  {inner}
                </button>
              );
            }
            return (
              <div
                key={person.id}
                className={className}
                style={style}
                role="img"
                aria-label={isShown ? word : isTarget ? 'Empty place: put the person here' : 'Empty place'}
              >
                {inner}
              </div>
            );
          })}
          {familyComplete && <span className={styles.flash} aria-hidden="true" />}
        </div>

        {level.mode === 'place' && !familyComplete && (
          <div className={styles.tray} aria-label="People to put in the tree">
            {tray
              .filter((person) => !placed.includes(person.id))
              .map((person) => {
                const dragging = drag?.id === person.id && drag.moved;
                return (
                  <button
                    key={person.id}
                    type="button"
                    className={[
                      styles.card,
                      wrongId === person.id ? styles.cardWrong : '',
                      dragging ? styles.cardDragging : '',
                      hinting && target?.id === person.id ? hintStyles.shine : '',
                    ].join(' ')}
                    style={
                      {
                        '--frame': person.frame,
                        transform: dragging ? `translate(${drag.dx}px, ${drag.dy}px) scale(1.1)` : undefined,
                      } as CSSProperties
                    }
                    aria-label="A person: put them in the tree"
                    onPointerDown={(event) => onCardDown(event, person)}
                    onPointerMove={onCardMove}
                    onPointerUp={(event) => onCardUp(event, person)}
                    onPointerCancel={() => setDrag(null)}
                    onClick={() => onCardClick(person)}
                  >
                    <span className={styles.cardFace} aria-hidden="true">
                      {person.emoji}
                    </span>
                  </button>
                );
              })}
          </div>
        )}

        {familyComplete && !lessonComplete ? (
          <button
            ref={(node) => {
              nextRef.current = node;
            }}
            className={styles.nextButton}
            type="button"
            onClick={nextFamily}
          >
            {isLastFamily ? 'Next level · ด่านต่อไป' : 'Next family · ครอบครัวต่อไป'} →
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

export default function FamilyTree() {
  return (
    <>
      <FamilyTreeContent />
      <GameStatsFooter game="maze" totalLessons={CHIANG_MAI_LESSON_COUNT} />
    </>
  );
}
