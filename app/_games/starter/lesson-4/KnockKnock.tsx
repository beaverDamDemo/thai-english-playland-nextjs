'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import MusicToggle from '../../../_components/MusicToggle';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { getMusicEnabled } from '@/app/_lib/client/music';
import { pingLessonOpen, recordAnswer, saveProgressDelta } from '@/app/_lib/client/progress';
import lessonHeaderStyles from '@/app/_games/starter/lesson-1/ColorsSvgViewer.module.css';
import { PHASES, PHRASES, VISITS, type PhraseId } from './visits';
import styles from './KnockKnock.module.css';

/** knock: door closed, someone knocks · open: friend at the door, choose a greeting ·
 *  happy: right answer, friend replies · closing: door shuts before the next knock */
type Step = 'knock' | 'open' | 'happy' | 'closing';

const HAPPY_MS = 2300;
const CLOSING_MS = 650;

function speak(texts: string[]): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  texts.forEach((text) => {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'en-US';
    utterance.rate = 0.85;
    window.speechSynthesis.speak(utterance);
  });
}

/** Little sound effects, made with the Web Audio API; silent when music is turned off. */
function playSound(kind: 'knock' | 'yay'): void {
  if (!getMusicEnabled() || typeof window === 'undefined') return;
  try {
    const audioContext = new window.AudioContext();
    const now = audioContext.currentTime;
    const notes =
      kind === 'knock'
        ? [
            { at: 0, frequency: 150 },
            { at: 0.22, frequency: 150 },
          ]
        : [
            { at: 0, frequency: 523 },
            { at: 0.12, frequency: 659 },
            { at: 0.24, frequency: 784 },
          ];

    notes.forEach(({ at, frequency }, index) => {
      const oscillator = audioContext.createOscillator();
      const gain = audioContext.createGain();
      const startAt = now + at;
      oscillator.type = kind === 'knock' ? 'triangle' : 'sine';
      oscillator.frequency.setValueAtTime(frequency, startAt);
      if (kind === 'knock') oscillator.frequency.exponentialRampToValueAtTime(70, startAt + 0.1);
      gain.gain.setValueAtTime(0.001, startAt);
      gain.gain.linearRampToValueAtTime(kind === 'knock' ? 0.35 : 0.06, startAt + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, startAt + (kind === 'knock' ? 0.12 : 0.22));
      oscillator.connect(gain);
      gain.connect(audioContext.destination);
      oscillator.start(startAt);
      oscillator.stop(startAt + 0.25);
      if (index === notes.length - 1) oscillator.onended = () => void audioContext.close();
    });
    void audioContext.resume();
  } catch {
    // Sound is optional; carry on silently if the browser can't play it.
  }
}

function KnockKnockContent() {
  const [visitIndex, setVisitIndex] = useState(0);
  const [step, setStep] = useState<Step>('knock');
  const [wrong, setWrong] = useState<PhraseId[]>([]);
  const [shaking, setShaking] = useState<PhraseId | null>(null);
  const [finished, setFinished] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const savedRef = useRef(false);
  const doorRef = useRef<HTMLButtonElement | null>(null);

  const visit = VISITS[visitIndex];
  const phase = finished ? 'night' : visit.phase;
  const stickers = VISITS.slice(0, finished ? VISITS.length : visitIndex + (step === 'happy' || step === 'closing' ? 1 : 0));

  useEffect(() => {
    pingLessonOpen('starter');
    return () => {
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  // A new friend knocks.
  useEffect(() => {
    if (step === 'knock' && !finished) playSound('knock');
  }, [step, visitIndex, finished]);

  useEffect(() => {
    if (!finished || savedRef.current) return;
    savedRef.current = true;
    void saveProgressDelta('starter', { completed: true });
  }, [finished]);

  function later(ms: number, action: () => void): void {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(action, ms);
  }

  function openDoor(): void {
    if (step !== 'knock') return;
    setStep('open');
    if (visit.situation === 'says-hi') speak(['Hi!']);
  }

  function choose(id: PhraseId): void {
    if (step !== 'open' || wrong.includes(id)) return;

    if (id !== visit.answer) {
      recordAnswer('starter', false);
      setWrong((current) => [...current, id]);
      setShaking(id);
      window.setTimeout(() => setShaking(null), 450);
      speak([PHRASES[id].en]);
      return;
    }

    recordAnswer('starter', true);
    setStep('happy');
    playSound('yay');
    speak([PHRASES[id].en, visit.reply.en]);

    later(HAPPY_MS, () => {
      if (visitIndex === VISITS.length - 1) {
        setFinished(true);
        return;
      }
      setStep('closing');
      later(CLOSING_MS, () => {
        setVisitIndex((index) => index + 1);
        setWrong([]);
        setStep('knock');
        doorRef.current?.focus({ preventScroll: true });
      });
    });
  }

  function playAgain(): void {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    savedRef.current = false;
    pingLessonOpen('starter');
    setVisitIndex(0);
    setWrong([]);
    setShaking(null);
    setStep('knock');
    setFinished(false);
  }

  const doorOpen = !finished && (step === 'open' || step === 'happy');
  const showFriends = !finished && step !== 'knock';
  const phaseInfo = PHASES[phase];

  return (
    <main className={styles.page} data-phase={phase}>
      <header
        className={lessonHeaderStyles.header}
        data-game="starter"
        style={{ '--game-bg': '#b45309', '--game-bg-dark': '#6b3410' } as CSSProperties}
      >
        <Link href="/zones/starter" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle} id="knock-knock-title">
          Knock Knock! 🚪
        </h1>
        <span className={styles.phaseTag}>
          <span aria-hidden="true">{phaseInfo.emoji}</span> {phaseInfo.en} ·{' '}
          <span lang="th">{phaseInfo.th}</span>
        </span>
        <MusicToggle />
      </header>
      {finished && <UnlockToast />}

      <section className={styles.game} aria-labelledby="knock-knock-title">
        <ol className={styles.dots} aria-label={`Friend ${Math.min(visitIndex + 1, VISITS.length)} of ${VISITS.length}`}>
          {VISITS.map((item, index) => (
            <li
              key={index}
              className={`${styles.dot} ${index < stickers.length ? styles.dotDone : ''} ${
                index === visitIndex && !finished ? styles.dotCurrent : ''
              }`}
            />
          ))}
        </ol>

        <div
          className={`${styles.scene} ${finished ? styles.lightsOut : ''}`}
          data-phase={phase}
          data-step={step}
        >
          <span className={styles.sun} aria-hidden="true" />
          <span className={styles.moon} aria-hidden="true" />
          <span className={`${styles.cloud} ${styles.cloudOne}`} aria-hidden="true" />
          <span className={`${styles.cloud} ${styles.cloudTwo}`} aria-hidden="true" />
          <span className={styles.stars} aria-hidden="true" />
          <span className={styles.ground} aria-hidden="true" />

          <div className={styles.house}>
            <span className={styles.roof} aria-hidden="true" />
            <div className={styles.wall}>
              <span className={`${styles.window} ${styles.windowLeft}`} aria-hidden="true" />
              <span className={`${styles.window} ${styles.windowRight}`} aria-hidden="true" />
              <div className={styles.doorway}>
                <button
                  ref={doorRef}
                  type="button"
                  className={`${styles.door} ${doorOpen ? styles.doorOpen : ''} ${
                    step === 'knock' && !finished ? styles.doorKnocking : ''
                  }`}
                  onClick={openDoor}
                  disabled={step !== 'knock' || finished}
                  aria-label="Someone is knocking. Open the door."
                >
                  <span className={styles.knob} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {showFriends ? (
            <div
              className={`${styles.friends} ${styles[`situation-${visit.situation}`] ?? ''} ${
                step === 'happy' ? styles.friendsHappy : ''
              } ${step === 'closing' ? styles.friendsGone : ''}`}
              aria-hidden="true"
            >
              {visit.friends.map((friend, index) => (
                <span key={index} className={styles.friend}>
                  {friend}
                </span>
              ))}
              {visit.situation === 'arrive' ? <span className={styles.clue}>👋</span> : null}
              {visit.situation === 'leave' ? <span className={styles.clue}>🎒</span> : null}
              {visit.situation === 'bedtime' ? <span className={`${styles.clue} ${styles.zzz}`}>💤</span> : null}
              {visit.gift ? <span className={styles.gift}>{visit.gift}</span> : null}
            </div>
          ) : null}

          {step === 'knock' && !finished ? (
            <p className={styles.knockBubble} aria-hidden="true">
              Knock knock!
            </p>
          ) : null}
          {step === 'open' && visit.situation === 'says-hi' ? (
            <p className={styles.speech} aria-hidden="true">
              Hi!
            </p>
          ) : null}
          {step === 'happy' && !finished ? (
            <p className={styles.speech} aria-hidden="true">
              {visit.reply.en}
            </p>
          ) : null}
          {finished ? (
            <p className={styles.sleepBubble} aria-hidden="true">
              💤
            </p>
          ) : null}
        </div>

        {finished ? (
          <div className={styles.panel} role="status">
            <p className={styles.bigLine}>Good night! The day is over. 🌙</p>
            <p lang="th" className={styles.thai}>
              ราตรีสวัสดิ์! หมดวันแล้ว เธอทักทายเพื่อน ๆ ครบทุกคนเลย
            </p>
            <div className={styles.buttons}>
              <button type="button" className={styles.secondaryButton} onClick={playAgain}>
                Play again · เล่นอีกครั้ง
              </button>
              <Link href="/zones/starter" className={styles.primaryButton}>
                Return to Starter Zone · กลับไปหน้าบทเรียน
              </Link>
            </div>
          </div>
        ) : step === 'knock' ? (
          <div className={styles.panel}>
            <p className={styles.bigLine}>Someone is at the door! 🚪</p>
            <p lang="th" className={styles.thai}>
              มีคนมาเคาะประตู แตะที่ประตูเพื่อเปิดเลย
            </p>
            <button type="button" className={styles.primaryButton} onClick={openDoor}>
              Open the door · เปิดประตู
            </button>
          </div>
        ) : (
          <div className={styles.panel}>
            <p className={styles.sceneLine}>{visit.scene.en}</p>
            <p lang="th" className={styles.thai}>
              {visit.scene.th}
            </p>
            <p className={styles.ask} aria-live="polite">
              {step === 'happy' ? (
                <>
                  ✓ {visit.reply.en} <span lang="th">· {visit.reply.th}</span>
                </>
              ) : wrong.length > 0 ? (
                <span className={styles.tryAgain}>Hmm? 🤔 Try again · ลองอีกครั้ง</span>
              ) : (
                <>
                  What do you say? <span lang="th">· พูดว่าอะไรดี?</span>
                </>
              )}
            </p>

            <div className={styles.choices} role="group" aria-label="Greetings">
              {visit.options.map((id) => {
                const phrase = PHRASES[id];
                const isAnswer = step === 'happy' && id === visit.answer;
                return (
                  <div key={id} className={styles.choiceRow}>
                    <button
                      type="button"
                      className={`${styles.choice} ${shaking === id ? styles.shake : ''} ${
                        isAnswer ? styles.choiceRight : ''
                      }`}
                      disabled={step !== 'open' || wrong.includes(id)}
                      onClick={() => choose(id)}
                    >
                      <span className={styles.choiceEmoji} aria-hidden="true">
                        {phrase.emoji}
                      </span>
                      <span className={styles.choiceText}>
                        <span className={styles.choiceEnglish}>{phrase.en}</span>
                        <span lang="th" className={styles.choiceThai}>
                          {phrase.th}
                        </span>
                      </span>
                    </button>
                    <button
                      type="button"
                      className={styles.listen}
                      onClick={() => speak([phrase.en])}
                      aria-label={`Listen: ${phrase.en}`}
                    >
                      🔊
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className={styles.album}>
          <p className={styles.albumTitle}>
            Sticker album · <span lang="th">สมุดสติกเกอร์</span> {stickers.length}/{VISITS.length}
          </p>
          <ol className={styles.albumSlots} aria-label={`${stickers.length} of ${VISITS.length} stickers`}>
            {VISITS.map((item, index) => (
              <li key={index} className={`${styles.slot} ${index < stickers.length ? styles.slotFilled : ''}`}>
                {index < stickers.length ? item.sticker : ''}
              </li>
            ))}
          </ol>
        </div>
      </section>
    </main>
  );
}

export default function KnockKnock() {
  return (
    <>
      <KnockKnockContent />
      <GameStatsFooter game="starter" totalLessons={7} />
    </>
  );
}
