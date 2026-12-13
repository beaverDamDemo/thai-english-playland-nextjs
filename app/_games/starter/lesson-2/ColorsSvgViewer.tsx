'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MusicToggle from '../../../_components/MusicToggle';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import { useThaiQuestion } from '@/app/_games/maze/_components/useThaiQuestion';
import headerStyles from './ColorsSvgViewer.module.css';
import styles from './Colors.module.css';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak, stopSpeaking } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import { ALL_QUESTIONS, type ColorQuestion } from './colorQuestions';
import { PICTURE_ALIVE } from './alive';
import {
  COLOR_LEVELS,
  COLOR_PICTURES,
  COLOR_SWATCH,
  COLOR_TH,
  COLOR_WORDS,
  isColorWord,
  pickPicture,
  type ColorPicture,
  type ColorWord,
} from './pictures';

const SHAPES = 'path,rect,circle,ellipse,polygon,polyline';
/** Uncoloured parts use a light hatched pattern (defined in the SVG below), like a colouring book. */
const UNCOLORED = 'url(#uncolored)';
/** Pause after a right answer while the part colours in, before the next colour. */
const COLOR_IN_MS = 1100;

function shuffle<T>(arr: readonly T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Questions whose right answer is exactly this colour word. */
function questionsFor(word: ColorWord): ColorQuestion[] {
  return ALL_QUESTIONS.filter((q) => q.options[q.answer] === word);
}

/** An unused question for a colour, with its options in a new random order. */
function makeQuestion(word: ColorWord, used: Set<string>): ColorQuestion {
  const pool = questionsFor(word);
  const fresh = pool.filter((q) => !used.has(q.q));
  const choice = shuffle(fresh.length > 0 ? fresh : pool)[0];
  used.add(choice.q);
  const options = shuffle(choice.options);
  return { ...choice, options, answer: options.indexOf(word) };
}

/** Read a shape's own fill (inline style first, then the attribute). */
function fillOf(el: Element): string | null {
  const inStyle = (el.getAttribute('style') ?? '').match(/fill:\s*([^;}\s]+)/);
  return inStyle ? inStyle[1].trim() : el.getAttribute('fill');
}

function setFill(el: Element, fill: string): void {
  const style = (el.getAttribute('style') ?? '').replace(/fill:\s*[^;}\s]+;?/g, '').trim();
  el.setAttribute('style', `${style}${style && !style.endsWith(';') ? ';' : ''}fill:${fill}`);
}

/** Swap every filled shape in a colour group to the hatched "not coloured yet" look. */
function uncolorGroup(groupEl: Element): void {
  groupEl.querySelectorAll(SHAPES).forEach((el) => {
    const original = fillOf(el);
    if (!original || original === 'none') return;
    el.setAttribute('data-original-fill', original);
    el.removeAttribute('fill');
    setFill(el, UNCOLORED);
  });
}

/** Give a colour group its real colours back, with a short glow-in. */
function colorGroup(groupEl: SVGGElement): void {
  groupEl.querySelectorAll(SHAPES).forEach((el) => {
    const original = el.getAttribute('data-original-fill');
    if (original) setFill(el, original);
  });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduceMotion && typeof groupEl.animate === 'function') {
    groupEl.animate([{ opacity: 0.25 }, { opacity: 1 }], { duration: 700, easing: 'ease-out' });
  }
}

const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

type Tap = { key: string; ok: boolean; id: number };

function ColorsContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('colors');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => COLOR_LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(COLOR_LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [justFinishedAll, setJustFinishedAll] = useState(false);

  const pictureRef = useRef<SVGGElement>(null);
  const usedQuestionsRef = useRef(new Set<string>());
  /** Pictures shown on this visit, so each level gets a different one. */
  const shownPicturesRef = useRef<string[]>([]);
  const tapIdRef = useRef(0);
  const advanceTimerRef = useRef<number | undefined>(undefined);
  const [picture, setPicture] = useState<ColorPicture | null>(null);
  const [pictureError, setPictureError] = useState(false);
  const [colorOrder, setColorOrder] = useState<ColorWord[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [question, setQuestion] = useState<ColorQuestion | null>(null);
  const [crayons, setCrayons] = useState<ColorWord[]>(() => [...COLOR_WORDS]);
  const [misses, setMisses] = useState(0);
  const [lastTap, setLastTap] = useState<Tap | null>(null);
  const [colouring, setColouring] = useState(false);

  const level = COLOR_LEVELS[levelIndex];
  const target = colorOrder[revealedCount];
  const pictureDone = colorOrder.length > 0 && revealedCount >= colorOrder.length;
  const showHint = showsHint(misses);
  const thaiQuestion = useThaiQuestion(level.kind === 'think' ? (question?.q ?? '') : '');

  useEffect(() => {
    pingLessonOpen('starter');
    return () => {
      window.clearTimeout(advanceTimerRef.current);
      stopSpeaking();
    };
  }, []);

  /** Start a level: new picture (never the one just played), crayons in a new order. */
  const startLevel = useCallback((index: number, requested?: string) => {
    window.clearTimeout(advanceTimerRef.current);
    setLevelIndex(index);
    setColorOrder([]);
    setRevealedCount(0);
    setQuestion(null);
    setMisses(0);
    setLastTap(null);
    setColouring(false);
    setPictureError(false);
    setCrayons(shuffle(COLOR_WORDS));
    const next = COLOR_PICTURES.find((p) => p.id === requested) ?? pickPicture(shownPicturesRef.current);
    shownPicturesRef.current = [...shownPicturesRef.current, next.id].slice(-(COLOR_PICTURES.length - 2));
    setPicture(next);
  }, []);

  // Progress has loaded: open the first unfinished level.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? COLOR_LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      // In development, ?picture=<id> opens a specific picture for checking.
      const requested =
        process.env.NODE_ENV !== 'production'
          ? (new URLSearchParams(window.location.search).get('picture') ?? undefined)
          : undefined;
      startLevel(firstOpen === -1 ? 0 : firstOpen, requested);
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState, startLevel]);

  // Load the picture, hatch its colour parts, and line up the colours in random order.
  useEffect(() => {
    const container = pictureRef.current;
    if (!picture || !container) return;
    let cancelled = false;
    container.replaceChildren();

    fetch(picture.src)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.text();
      })
      .then((text) => {
        if (cancelled) return;
        const doc = new DOMParser().parseFromString(text, 'image/svg+xml');
        const root = doc.documentElement;
        if (root.nodeName !== 'svg') throw new Error('Not an SVG');
        container.replaceChildren(document.importNode(root, true));

        const words: ColorWord[] = [];
        container.querySelectorAll('g[data-color-word]').forEach((group) => {
          const word = group.getAttribute('data-color-word');
          if (!isColorWord(word) || questionsFor(word).length === 0) {
            if (process.env.NODE_ENV !== 'production') {
              console.error(`Colors lesson: "${picture.src}" has a group with an unknown colour or no questions:`, word);
            }
            return;
          }
          uncolorGroup(group);
          if (!words.includes(word)) words.push(word);
        });
        if (words.length === 0) throw new Error('No colour groups');

        const order = shuffle(words);
        usedQuestionsRef.current = new Set();
        setColorOrder(order);
        setRevealedCount(0);
        setQuestion(makeQuestion(order[0], usedQuestionsRef.current));
      })
      .catch((error) => {
        console.error('Colors lesson: could not load the picture', error);
        if (!cancelled) setPictureError(true);
      });

    return () => {
      cancelled = true;
    };
    // progressLoaded: the picture's <g> only exists once the game is on screen.
  }, [picture, progressLoaded]);

  /** What the 🔊 button (and the start of each colour) says. */
  const prompt =
    !target ? '' : level.kind === 'think' ? (question?.q ?? '') : capitalize(target);

  // Say each new colour (Listen) or question (Think). Read is about reading, so it stays quiet.
  useEffect(() => {
    if (!prompt || level.kind === 'read') return;
    speak(level.kind === 'listen' ? `${prompt}.` : prompt);
  }, [prompt, level.kind]);

  // A finished picture finishes its level (saved once).
  useEffect(() => {
    if (!pictureDone || finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
    if (next.every(Boolean)) setJustFinishedAll(true);
  }, [pictureDone, levelIndex, save]);

  useEffect(() => {
    if (pictureDone && picture) speak(`Great job! You colored the ${picture.title}!`);
  }, [pictureDone, picture]);

  // A finished picture comes alive (alive.tsx): its parts get moving classes.
  const alive = pictureDone && picture ? PICTURE_ALIVE[picture.id] : undefined;
  useEffect(() => {
    const container = pictureRef.current;
    if (!alive?.parts || !container) return;
    const moved: Array<[Element, string]> = [];
    for (const [selector, name] of alive.parts) {
      container.querySelectorAll(selector).forEach((element) => {
        element.classList.add(name);
        moved.push([element, name]);
      });
    }
    return () => moved.forEach(([element, name]) => element.classList.remove(name));
  }, [alive]);

  function answer(key: string, isCorrect: boolean): void {
    if (!target || colouring || pictureDone) return;
    recordAnswer('starter', isCorrect);
    tapIdRef.current += 1;
    setLastTap({ key, ok: isCorrect, id: tapIdRef.current });

    if (!isCorrect) {
      setMisses((value) => value + 1);
      // Listening is hard: say the colour again after a miss.
      if (level.kind === 'listen') speak(`${capitalize(target)}.`);
      return;
    }

    setColouring(true);
    speak(`${capitalize(target)}!`);
    pictureRef.current
      ?.querySelectorAll<SVGGElement>(`g[data-color-word="${target}"]`)
      .forEach(colorGroup);
    advanceTimerRef.current = window.setTimeout(() => {
      const next = revealedCount + 1;
      setRevealedCount(next);
      setMisses(0);
      setLastTap(null);
      setColouring(false);
      if (next < colorOrder.length) setQuestion(makeQuestion(colorOrder[next], usedQuestionsRef.current));
    }, COLOR_IN_MS);
  }

  function nextLevel(): void {
    const order = COLOR_LEVELS.map((_, offset) => (levelIndex + 1 + offset) % COLOR_LEVELS.length);
    const open = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(open ?? (levelIndex + 1) % COLOR_LEVELS.length);
  }

  if (!progressLoaded) return <LessonStateLoading error={loadError} />;

  const allFinished = finishedLevels.every(Boolean);
  const completedLevels = finishedLevels.filter(Boolean).length;
  const wrongTap = lastTap && !lastTap.ok ? lastTap : null;

  // The big line at the top, the Thai under it, and the status under that.
  let english = '';
  let thai = '';
  if (pictureDone) {
    english = `🎉 You colored the ${picture?.title}! ${picture?.emoji ?? ''}`;
    thai = `เก่งมาก! ระบายสี${picture?.titleTh ?? ''}เสร็จแล้ว`;
  } else if (level.kind === 'listen') {
    english = 'Listen. Tap the color you hear.';
    thai = 'ฟังแล้วแตะสีที่ได้ยิน';
  } else if (level.kind === 'read') {
    english = 'Read the word. Tap that color.';
    thai = 'อ่านคำ แล้วแตะสีนั้น';
  } else {
    english = question?.q ?? '';
    thai = thaiQuestion ?? '';
  }

  let status = '';
  let statusError = false;
  if (colouring && target) status = `${capitalize(target)}! · ${COLOR_TH[target]} ✓`;
  else if (showHint) status = HINT_TEXT;
  else if (wrongTap) {
    status = 'Try again. · ลองอีกครั้ง';
    statusError = true;
  }

  // The word to find: shown in Read, and in Listen after a miss or when this device can't speak.
  const showWord = target && !pictureDone &&
    (level.kind === 'read' || (level.kind === 'listen' && (misses > 0 || !canSpeak())));

  return (
    <main className={styles.page}>
      <header className={headerStyles.header} data-game="starter">
        <Link href="/zones/starter" className={headerStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Colors</h1>
        <span className={styles.lessonTag}>
          LEVEL {levelIndex + 1}/{COLOR_LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {justFinishedAll && <UnlockToast />}

      <section className={styles.workspace} aria-label="Colors game">
        {saveError && <LessonStateSaveError retry={retry} />}

        <ol className={styles.levels} aria-label={`Levels completed: ${completedLevels} of ${COLOR_LEVELS.length}`}>
          {COLOR_LEVELS.map((item, index) => {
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
                key={item.kind}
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
          {thai ? (
            <p className={styles.instructionThai} lang="th">
              {thai}
            </p>
          ) : null}
          <p className={`${styles.status} ${statusError ? styles.statusError : ''}`} aria-live="polite">
            {status}
          </p>
        </div>

        <div className={styles.gameLayout}>
          <div className={styles.pictureArea}>
            <svg
              className={`${styles.picture} ${alive ? styles.alive : ''}`}
              viewBox="0 0 1024 1536"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label={picture ? `A picture of a ${picture.title} to color in` : 'Loading a picture'}
            >
              <defs>
                <pattern
                  id="uncolored"
                  width="28"
                  height="28"
                  patternUnits="userSpaceOnUse"
                  patternTransform="rotate(45)"
                >
                  <rect width="28" height="28" fill="#ececec" />
                  <rect width="9" height="28" fill="#d6d6d6" />
                </pattern>
              </defs>
              {/* Colouring-sheet paper behind the picture. */}
              <rect x="16" y="16" width="992" height="1504" rx="64" fill="#fffaf0" />
              <g ref={pictureRef} className={alive?.whole} />
              {alive?.extra ? <g aria-hidden="true">{alive.extra}</g> : null}
            </svg>
            <div className={styles.dots} aria-label={`${revealedCount} of ${colorOrder.length} colors found`}>
              {colorOrder.map((word, i) => (
                <span
                  key={word}
                  className={`${styles.dot} ${i < revealedCount ? styles.dotDone : ''}`}
                  style={i < revealedCount ? { background: COLOR_SWATCH[word] } : undefined}
                  title={i < revealedCount ? word : undefined}
                />
              ))}
            </div>
            {process.env.NODE_ENV !== 'production' && (
              <aside className={styles.debugOverlay} aria-label="Lesson debug information">
                <span>Picture: {picture?.id ?? '…'}</span>
                <span>Now: {target ?? '—'}</span>
              </aside>
            )}
          </div>

          <aside className={styles.toolPanel} aria-label="Controls">
            {pictureError ? (
              <>
                <p className={styles.panelNote} role="alert">
                  Sorry, the picture did not load. · <span lang="th">ขออภัย โหลดรูปไม่สำเร็จ</span>
                </p>
                <button type="button" className={styles.nextButton} onClick={() => startLevel(levelIndex)}>
                  Try another picture · ลองรูปอื่น
                </button>
              </>
            ) : pictureDone ? (
              <>
                {allFinished ? (
                  <Link href="/zones/starter" className={styles.nextButton}>
                    All done! · กลับไปหน้าบทเรียน
                  </Link>
                ) : (
                  <button type="button" className={styles.nextButton} onClick={nextLevel}>
                    Next level · ด่านต่อไป →
                  </button>
                )}
                <button type="button" className={styles.againButton} onClick={() => startLevel(levelIndex)}>
                  🖍️ Color another picture · ระบายรูปอื่น
                </button>
              </>
            ) : !target ? (
              <p className={styles.panelNote}>Loading… · กำลังโหลด…</p>
            ) : (
              <>
                {showWord ? (
                  <p className={styles.targetWord}>
                    {target}
                    {level.kind === 'listen' ? (
                      <span lang="th" className={styles.targetThai}>
                        {COLOR_TH[target]}
                      </span>
                    ) : null}
                  </p>
                ) : null}

                {level.kind === 'think' && question ? (
                  <div className={styles.options}>
                    {question.options.map((option, i) => {
                      const right = i === question.answer;
                      const wiggle = wrongTap?.key === option;
                      return (
                        <button
                          key={wiggle ? `${option}-${wrongTap.id}` : option}
                          type="button"
                          className={`${styles.option} ${wiggle ? styles.wrong : ''} ${
                            (colouring || showHint) && right ? hintStyles.shine : ''
                          }`}
                          onClick={() => answer(option, right)}
                        >
                          {option}
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className={styles.crayons} role="group" aria-label="Crayons">
                    {crayons.map((word) => {
                      const right = word === target;
                      const wiggle = wrongTap?.key === word;
                      return (
                        <button
                          key={wiggle ? `${word}-${wrongTap.id}` : word}
                          type="button"
                          className={`${styles.crayon} ${wiggle ? styles.wrong : ''} ${
                            (colouring || showHint) && right ? hintStyles.shine : ''
                          }`}
                          aria-label={word}
                          onClick={() => answer(word, right)}
                        >
                          <span
                            className={styles.crayonBody}
                            style={{ '--crayon': COLOR_SWATCH[word] } as React.CSSProperties}
                            aria-hidden="true"
                          />
                          {level.kind === 'listen' ? <span className={styles.crayonWord}>{word}</span> : null}
                        </button>
                      );
                    })}
                  </div>
                )}

                {canSpeak() ? (
                  <button className={styles.hearButton} type="button" onClick={() => speak(prompt)}>
                    <span>🔊 Hear it again</span>
                    <span lang="th" className={styles.thLine}>
                      ฟังอีกครั้ง
                    </span>
                  </button>
                ) : null}
              </>
            )}
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function ColorsSvgViewer() {
  return (
    <>
      <ColorsContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
