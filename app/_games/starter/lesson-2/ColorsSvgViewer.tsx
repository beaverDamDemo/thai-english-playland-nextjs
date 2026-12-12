'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import MusicToggle from '../../../_components/MusicToggle';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { useThaiQuestion } from '@/app/_games/maze/_components/useThaiQuestion';
import styles from './ColorsSvgViewer.module.css';
import {
  pingLessonOpen,
  recordAnswer,
  saveProgressDelta,
} from '@/app/_lib/client/progress';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import { ALL_QUESTIONS, type ColorQuestion } from './colorQuestions';
import {
  COLOR_PICTURES,
  COLOR_SWATCH,
  isColorWord,
  pickPicture,
  type ColorPicture,
  type ColorWord,
} from './pictures';

const SHAPES = 'path,rect,circle,ellipse,polygon,polyline';
/** Uncoloured parts use a light hatched pattern (defined in the SVG below), like a colouring book. */
const UNCOLORED = 'url(#uncolored)';

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Questions whose right answer is exactly this colour word. */
function questionsFor(word: ColorWord): ColorQuestion[] {
  return ALL_QUESTIONS.filter((q) => q.options[q.answer] === word);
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

/** Pick an unused question for a colour (falls back to any question for it). */
function nextQuestion(word: ColorWord, used: Set<string>): ColorQuestion {
  const pool = questionsFor(word);
  const fresh = pool.filter((q) => !used.has(q.q));
  const choice = shuffle(fresh.length > 0 ? fresh : pool)[0];
  used.add(choice.q);
  return choice;
}

export default function ColorsSvgViewer() {
  const pictureRef = useRef<SVGGElement>(null);
  const hasSavedCompletionRef = useRef(false);
  const usedQuestionsRef = useRef(new Set<string>());
  const [picture, setPicture] = useState<ColorPicture | null>(null);
  const [colorOrder, setColorOrder] = useState<ColorWord[]>([]);
  const [revealedCount, setRevealedCount] = useState(0);
  const [question, setQuestion] = useState<ColorQuestion | null>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [locked, setLocked] = useState(false);
  const [loadError, setLoadError] = useState(false);

  // Choose the picture after mounting (it is random, so it can't be part of the server HTML).
  useEffect(() => {
    pingLessonOpen('starter');
    let cancelled = false;
    queueMicrotask(() => {
      if (cancelled) return;
      // In development, ?picture=<id> opens a specific picture for checking.
      const wanted =
        process.env.NODE_ENV !== 'production'
          ? COLOR_PICTURES.find((p) => p.id === new URLSearchParams(window.location.search).get('picture'))
          : undefined;
      setPicture(wanted ?? pickPicture());
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Load the chosen picture, hatch its colour parts, and line up one question per colour.
  useEffect(() => {
    const container = pictureRef.current;
    if (!picture || !container) return;
    let cancelled = false;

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

        const order = shuffle(words);
        usedQuestionsRef.current = new Set();
        setColorOrder(order);
        setRevealedCount(0);
        setQuestion(order.length > 0 ? nextQuestion(order[0], usedQuestionsRef.current) : null);
      })
      .catch((error) => {
        console.error('Colors lesson: could not load the picture', error);
        if (!cancelled) setLoadError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [picture]);

  const allRevealed = colorOrder.length > 0 && revealedCount >= colorOrder.length;
  const currentWord = colorOrder[revealedCount];

  const handleAnswer = (optionIndex: number) => {
    if (locked || !question || !currentWord) return;
    const isCorrect = optionIndex === question.answer;
    recordAnswer('starter', isCorrect);
    setSelectedOption(optionIndex);
    setLocked(true);
    setFeedback(isCorrect ? 'correct' : 'wrong');

    if (isCorrect) {
      pictureRef.current
        ?.querySelectorAll<SVGGElement>(`g[data-color-word="${currentWord}"]`)
        .forEach(colorGroup);
    }

    setTimeout(
      () => {
        setFeedback(null);
        setLocked(false);
        setSelectedOption(null);
        if (!isCorrect) return;
        const next = revealedCount + 1;
        setRevealedCount(next);
        if (next < colorOrder.length) setQuestion(nextQuestion(colorOrder[next], usedQuestionsRef.current));
      },
      isCorrect ? 1400 : 900,
    );
  };

  const colorAnother = useCallback(() => {
    setColorOrder([]);
    setQuestion(null);
    setRevealedCount(0);
    setLoadError(false);
    setPicture((current) => pickPicture(current?.id));
  }, []);

  const thaiQuestion = useThaiQuestion(question?.q ?? '');

  useEffect(() => {
    if (!allRevealed || hasSavedCompletionRef.current) return;
    hasSavedCompletionRef.current = true;
    void saveProgressDelta('starter', { unlocked_lessons: 3, completed: true });
  }, [allRevealed]);

  return (
    <div className={styles.page}>
      <header className={styles.header} data-game="starter">
        <Link href="/zones/starter" className={styles.back}>
          <Image
            src="/assets/tinified/back.png"
            alt="Back"
            width={34}
            height={34}
          />
        </Link>
        <h1 className={styles.title}>Colors</h1>
        <div
          className={styles.dots}
          aria-label={`${revealedCount} of ${colorOrder.length} colors found`}
        >
          {colorOrder.map((word, i) => (
            <span
              key={word}
              className={`${styles.dot} ${i < revealedCount ? styles.dotDone : ''}`}
              style={i < revealedCount ? { background: COLOR_SWATCH[word] } : undefined}
              title={i < revealedCount ? word : undefined}
            />
          ))}
        </div>
        <MusicToggle />
      </header>
      {allRevealed && <UnlockToast />}

      <main className={styles.main}>
        <svg
          className={styles.svgCanvas}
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
          {/* Colouring-sheet paper behind the picture, so black outlines show on the dark page. */}
          <rect x="16" y="16" width="992" height="1504" rx="64" fill="#fffaf0" />
          <g ref={pictureRef} />
        </svg>
        {process.env.NODE_ENV !== 'production' && (
          <aside
            className={styles.debugOverlay}
            aria-label="Lesson debug information"
          >
            <strong>Debug</strong>
            <span>Picture: {picture?.id ?? '…'}</span>
            <span>Colors: {colorOrder.join(', ') || '…'}</span>
            <span>Now: {currentWord ?? '—'}</span>
            <span>Revealed: {revealedCount}</span>
          </aside>
        )}
      </main>

      <section className={styles.quiz}>
        {loadError ? (
          <div className={styles.complete}>
            <p>Sorry, the picture did not load. · ขออภัย โหลดรูปไม่สำเร็จ</p>
            <button type="button" className={styles.anotherBtn} onClick={colorAnother}>
              Try another picture · ลองรูปอื่น
            </button>
          </div>
        ) : !question && !allRevealed ? (
          <p className={styles.hint}>Loading…</p>
        ) : allRevealed ? (
          <div className={styles.complete}>
            <p>
              🎉 You colored the {picture?.title}! {picture?.emoji}
            </p>
            <p lang="th" className={styles.questionThai}>
              เก่งมาก! ระบายสี{picture?.titleTh}เสร็จแล้ว
            </p>
            <div className={styles.completeButtons}>
              <button type="button" className={styles.anotherBtn} onClick={colorAnother}>
                🖍️ Color another picture · ระบายรูปอื่น
              </button>
              <Link href="/zones/starter" className={styles.doneBtn}>
                ← Back to Starter Zone
              </Link>
            </div>
          </div>
        ) : question ? (
          <>
            <p className={styles.question}>
              {question.q}
              {question.icon && (
                <Image
                  src={question.icon}
                  alt=""
                  aria-hidden="true"
                  width={28}
                  height={28}
                  className={styles.questionIcon}
                />
              )}
            </p>
            {thaiQuestion && (
              <p className={styles.questionThai}>{thaiQuestion}</p>
            )}
            <div className={styles.options}>
              {question.options.map((opt, i) => {
                let cls = styles.option;
                if (feedback && i === question.answer)
                  cls += ` ${styles.optionCorrect}`;
                else if (selectedOption === i && feedback === 'wrong')
                  cls += ` ${styles.optionWrong}`;
                return (
                  <button
                    key={i}
                    onClick={() => handleAnswer(i)}
                    disabled={locked}
                    className={cls}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </>
        ) : null}
      </section>
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </div>
  );
}
