'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState, type CSSProperties, type MouseEvent } from 'react';
import MusicToggle from '../../../_components/MusicToggle';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import { getMusicEnabled } from '@/app/_lib/client/music';
import { pingLessonOpen, recordAnswer, saveProgressDelta } from '@/app/_lib/client/progress';
import { speak, stopSpeaking } from '@/app/_lib/client/speech';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';
import { HINT_TEXT, showsHint } from '@/app/_games/starter/_components/hint';
import { HOUSES, pickHouse, type HouseStyle } from './houses';
import { makeDay, PHASES, PHRASES, VISITS_PER_DAY, type PhraseId, type Visit } from './visits';
import styles from './KnockKnock.module.css';

/** knock: door closed, someone knocks · open: friend at the door, choose a greeting ·
 *  happy: right answer, friend replies · closing: door shuts before the next knock */
type Step = 'knock' | 'open' | 'happy' | 'closing';

const HAPPY_MS = 2300;
const CLOSING_MS = 650;
/** Knock Knock is Starter lesson 3, so finishing it opens lesson 4. */
const UNLOCKS_LESSON = 4;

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

/** Wrong answers wobble; the button stays usable so the child can keep trying. */
function wobble(element: HTMLElement): void {
  if (typeof element.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  element.animate(
    [
      { transform: 'translateX(0)' },
      { transform: 'translateX(-9px) rotate(-1deg)' },
      { transform: 'translateX(8px) rotate(1deg)' },
      { transform: 'translateX(-5px)' },
      { transform: 'translateX(3px)' },
      { transform: 'translateX(0)' },
    ],
    { duration: 420, easing: 'ease-out' },
  );
}

/** What the friend at the door says out loud when the door opens. */
function openingWords(visit: Visit): string {
  return visit.says ? PHRASES[visit.says].en : visit.scene.en;
}

function KnockKnockContent() {
  // The day is random, so it is made in the browser after the first render (no hydration mismatch).
  const [visits, setVisits] = useState<Visit[] | null>(null);
  /** Each day happens at a slightly different house. */
  const [house, setHouse] = useState<HouseStyle>(HOUSES[0]);
  const [visitIndex, setVisitIndex] = useState(0);
  const [step, setStep] = useState<Step>('knock');
  const [wrong, setWrong] = useState<PhraseId[]>([]);
  /** Every wrong tap on this visit (the same greeting twice counts twice), for the hint. */
  const [misses, setMisses] = useState(0);
  const [finished, setFinished] = useState(false);
  const timeoutRef = useRef<number | null>(null);
  const savedRef = useRef(false);
  const doorRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    pingLessonOpen('starter');
    const timer = window.setTimeout(() => {
      setVisits(makeDay());
      setHouse(pickHouse());
    }, 0);
    return () => {
      window.clearTimeout(timer);
      if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
      stopSpeaking();
    };
  }, []);

  // A new friend knocks.
  useEffect(() => {
    if (visits && step === 'knock' && !finished) playSound('knock');
  }, [visits, step, visitIndex, finished]);

  useEffect(() => {
    if (!finished || savedRef.current) return;
    savedRef.current = true;
    void saveProgressDelta('starter', { unlocked_lessons: UNLOCKS_LESSON, completed: true });
  }, [finished]);

  const visit = visits?.[visitIndex] ?? null;
  const total = visits?.length ?? VISITS_PER_DAY;
  const phase = finished ? 'night' : (visit?.phase ?? 'morning');
  const stickerCount = finished ? total : visitIndex + (step === 'happy' || step === 'closing' ? 1 : 0);
  /** Thai words and pictures on the choices appear only after a wrong try, so English comes first. */
  const showHints = wrong.length > 0 || step === 'happy';

  function later(ms: number, action: () => void): void {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    timeoutRef.current = window.setTimeout(action, ms);
  }

  function openDoor(): void {
    if (!visit || step !== 'knock' || finished) return;
    setStep('open');
    speak([openingWords(visit)]);
  }

  function hearFriend(): void {
    if (visit) speak([openingWords(visit)]);
  }

  function choose(id: PhraseId, event: MouseEvent<HTMLButtonElement>): void {
    if (!visit || !visits || step !== 'open') return;

    if (id !== visit.answer) {
      setMisses((count) => count + 1);
      if (!wrong.includes(id)) {
        recordAnswer('starter', false);
        setWrong((current) => [...current, id]);
      }
      wobble(event.currentTarget);
      speak([PHRASES[id].en]);
      return;
    }

    recordAnswer('starter', true);
    setStep('happy');
    playSound('yay');
    speak([PHRASES[id].en, visit.reply.en]);

    later(HAPPY_MS, () => {
      if (visitIndex === visits.length - 1) {
        setFinished(true);
        return;
      }
      setStep('closing');
      later(CLOSING_MS, () => {
        setVisitIndex((index) => index + 1);
        setWrong([]);
        setMisses(0);
        setStep('knock');
        doorRef.current?.focus({ preventScroll: true });
      });
    });
  }

  function playAgain(): void {
    if (timeoutRef.current) window.clearTimeout(timeoutRef.current);
    stopSpeaking();
    savedRef.current = false;
    pingLessonOpen('starter');
    setVisits(makeDay());
    setHouse(pickHouse(house.id));
    setVisitIndex(0);
    setWrong([]);
    setMisses(0);
    setStep('knock');
    setFinished(false);
  }

  const doorOpen = !finished && (step === 'open' || step === 'happy');
  const showFriends = Boolean(visit) && !finished && step !== 'knock';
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
        <div className={styles.stage}>
          <ol className={styles.dots} aria-label={`Friend ${Math.min(visitIndex + 1, total)} of ${total}`}>
            {Array.from({ length: total }, (_, index) => (
              <li
                key={index}
                className={`${styles.dot} ${index < stickerCount ? styles.dotDone : ''} ${
                  index === visitIndex && !finished ? styles.dotCurrent : ''
                }`}
              />
            ))}
          </ol>

          <div
            className={`${styles.scene} ${finished ? styles.lightsOut : ''}`}
            data-phase={phase}
            data-step={step}
            data-house={house.id}
          >
            <span className={styles.sun} aria-hidden="true" />
            <span className={styles.moon} aria-hidden="true" />
            <span className={`${styles.cloud} ${styles.cloudOne}`} aria-hidden="true" />
            <span className={`${styles.cloud} ${styles.cloudTwo}`} aria-hidden="true" />
            <span className={styles.stars} aria-hidden="true" />
            <span className={styles.ground} aria-hidden="true" />
            {house.extras.includes('fence') ? <span className={styles.fence} aria-hidden="true" /> : null}
            <span className={`${styles.garden} ${styles.gardenLeft}`} aria-hidden="true">
              {house.garden[0]}
            </span>
            <span className={`${styles.garden} ${styles.gardenRight}`} aria-hidden="true">
              {house.garden[1]}
            </span>

            <div
              className={styles.house}
              style={
                {
                  '--roof-bg': house.roof,
                  '--wall-bg': house.wall,
                  '--door-bg': house.door,
                  '--frame': house.frame,
                } as React.CSSProperties
              }
            >
              {house.extras.includes('chimney') ? <span className={styles.chimney} aria-hidden="true" /> : null}
              <span className={styles.roof} aria-hidden="true" />
              {house.extras.includes('thaiRoof') ? (
                <>
                  <span className={styles.roofTrim} aria-hidden="true" />
                  <span className={`${styles.horn} ${styles.hornLeft}`} aria-hidden="true" />
                  <span className={`${styles.horn} ${styles.hornRight}`} aria-hidden="true" />
                  <span className={styles.spire} aria-hidden="true" />
                </>
              ) : null}
              <div className={styles.wall}>
                <span
                  className={`${styles.window} ${styles.windowLeft} ${styles[`window-${house.windowShape}`] ?? ''}`}
                  aria-hidden="true"
                />
                <span
                  className={`${styles.window} ${styles.windowRight} ${styles[`window-${house.windowShape}`] ?? ''}`}
                  aria-hidden="true"
                />
                <div className={styles.doorway}>
                  <button
                    ref={doorRef}
                    type="button"
                    className={`${styles.door} ${doorOpen ? styles.doorOpen : ''} ${
                      step === 'knock' && visit && !finished ? styles.doorKnocking : ''
                    }`}
                    onClick={openDoor}
                    disabled={!visit || step !== 'knock' || finished}
                    aria-label="Someone is knocking. Open the door."
                  >
                    <span className={styles.knob} aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {showFriends && visit ? (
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
                {visit.situation === 'arrive' && !visit.says ? <span className={styles.clue}>👋</span> : null}
                {visit.situation === 'leave' ? <span className={styles.clue}>🎒</span> : null}
                {visit.situation === 'bedtime' ? <span className={`${styles.clue} ${styles.zzz}`}>💤</span> : null}
                {visit.gift ? <span className={styles.gift}>{visit.gift}</span> : null}
              </div>
            ) : null}

            {step === 'knock' && visit && !finished ? (
              <p className={styles.knockBubble} aria-hidden="true">
                Knock knock!
              </p>
            ) : null}
            {step === 'open' && visit?.says ? (
              <button
                type="button"
                className={`${styles.speech} ${styles.speechListen}`}
                onClick={hearFriend}
                aria-label="Listen again"
              >
                🔊
              </button>
            ) : null}
            {step === 'happy' && visit && !finished ? (
              <p className={styles.speech} aria-hidden="true">
                {visit.says ? `${PHRASES[visit.says].en} ${visit.reply.en}` : visit.reply.en}
              </p>
            ) : null}
            {finished ? (
              <p className={styles.sleepBubble} aria-hidden="true">
                💤
              </p>
            ) : null}
          </div>
        </div>

        <div className={styles.side}>
          {finished ? (
            <div className={styles.panel} role="status">
              <p className={styles.bigLine}>Good night! The day is over. 🌙</p>
              <p lang="th" className={styles.thai}>
                ราตรีสวัสดิ์! หมดวันแล้ว เธอทักทายเพื่อน ๆ ครบทุกคนเลย
              </p>
              <div className={styles.buttons}>
                <button type="button" className={styles.secondaryButton} onClick={playAgain}>
                  New day · วันใหม่
                </button>
                <Link href="/zones/starter" className={styles.primaryButton}>
                  Return to Starter Zone · กลับไปหน้าบทเรียน
                </Link>
              </div>
            </div>
          ) : !visit || step === 'knock' ? (
            <div className={styles.panel}>
              <p className={styles.bigLine}>Someone is at the door! 🚪</p>
              <p lang="th" className={styles.thai}>
                มีคนมาเคาะประตู แตะที่ประตูเพื่อเปิดเลย
              </p>
              <button type="button" className={styles.primaryButton} onClick={openDoor} disabled={!visit}>
                Open the door · เปิดประตู
              </button>
            </div>
          ) : (
            <div className={styles.panel}>
              <p className={styles.sceneLine}>{visit.scene.en}</p>
              <p lang="th" className={styles.thai}>
                {visit.scene.th}
              </p>
              {visit.says ? (
                <button type="button" className={styles.hearButton} onClick={hearFriend}>
                  <span aria-hidden="true">🔊</span> Listen again · ฟังอีกครั้ง
                </button>
              ) : null}
              <p className={styles.ask} aria-live="polite">
                {step === 'happy' ? (
                  <>
                    ✓ {visit.reply.en} <span lang="th">· {visit.reply.th}</span>
                  </>
                ) : showsHint(misses) ? (
                  <span className={styles.tryAgain}>{HINT_TEXT}</span>
                ) : wrong.length > 0 ? (
                  <span className={styles.tryAgain}>Hmm? 🤔 Try again · ลองอีกครั้ง</span>
                ) : visit.says ? (
                  <>
                    Say it back! <span lang="th">· พูดตอบกลับ</span>
                  </>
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
                  const triedWrong = wrong.includes(id);
                  const shine = step === 'open' && showsHint(misses) && id === visit.answer;
                  return (
                    <div key={id} className={styles.choiceRow}>
                      <button
                        type="button"
                        className={`${styles.choice} ${isAnswer ? styles.choiceRight : ''} ${
                          triedWrong ? styles.choiceWrong : ''
                        } ${step === 'happy' && !isAnswer ? styles.choiceDone : ''} ${shine ? hintStyles.shine : ''}`}
                        disabled={step !== 'open'}
                        onClick={(event) => choose(id, event)}
                      >
                        {showHints ? (
                          <span className={styles.choiceEmoji} aria-hidden="true">
                            {phrase.emoji}
                          </span>
                        ) : null}
                        <span className={styles.choiceText}>
                          <span className={styles.choiceEnglish}>{phrase.en}</span>
                          {showHints ? (
                            <span lang="th" className={styles.choiceThai}>
                              {phrase.th}
                            </span>
                          ) : null}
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
              Sticker album · <span lang="th">สมุดสติกเกอร์</span> {stickerCount}/{total}
            </p>
            <ol className={styles.albumSlots} aria-label={`${stickerCount} of ${total} stickers`}>
              {Array.from({ length: total }, (_, index) => (
                <li key={index} className={`${styles.slot} ${index < stickerCount ? styles.slotFilled : ''}`}>
                  {index < stickerCount && visits ? visits[index].sticker : ''}
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
    </main>
  );
}

export default function KnockKnock() {
  return (
    <>
      <KnockKnockContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
