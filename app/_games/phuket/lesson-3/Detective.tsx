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
import Person, { type PersonLook } from '../../the-golden-baht-casino/lesson-1/Person';
import styles from './Detective.module.css';
import {
  COLORS,
  LEVELS,
  PETS,
  clueText,
  genderOf,
  isOwnerWord,
  makeGame,
  shuffle,
  traitText,
  type Game,
  type Gender,
  type Picture,
  type Suspect,
  type Text,
  type Word,
} from './suspects';

type Message = Text & { ok: boolean };
/** Each round: a picture question wins a clue, then the people who fit it are tapped. */
type Phase = 'question' | 'clue';

/** Page colours (Beach Talk's), random for every level played. */
const PALETTES = ['morning', 'sunset', 'pier', 'night', 'cafe'];
const STOLEN = [
  { en: 'mango', emoji: '🥭' },
  { en: 'cake', emoji: '🎂' },
  { en: 'pizza', emoji: '🍕' },
  { en: 'coconut', emoji: '🥥' },
  { en: 'ice cream', emoji: '🍨' },
];
const HAIR_COLORS = ['#2b1c16', '#5a3420', '#15151c', '#8a5a2b'];
const SKINS = ['#f2c79b', '#d99f6c', '#b97a4b', '#f7d9b8'];

type Look = { palette: string; board: number; stolen: (typeof STOLEN)[number]; seed: number };

function randomLook(previous: Look | null): Look {
  return {
    palette: shuffle(PALETTES.filter((palette) => palette !== previous?.palette))[0],
    board: Math.floor(Math.random() * 3),
    stolen: shuffle(STOLEN.filter((stolen) => stolen !== previous?.stolen))[0],
    seed: Math.floor(Math.random() * 4),
  };
}

/** How somebody looks: hair, skin and colours follow the name, so a person never changes. */
function lookOf(person: { name: string; nameTh: string }, gender: Gender, seed: number, extra: PersonLook['extra'], shirt: string): PersonLook {
  const number = person.name.charCodeAt(0) + person.name.charCodeAt(1) + seed;
  return {
    ...person,
    hair: gender === 'man' ? (number % 2 ? 'short' : 'curly') : number % 2 ? 'long' : 'bun',
    hairColor: HAIR_COLORS[number % 4],
    skin: SKINS[(number >> 1) % 4],
    shirt,
    extra,
  };
}

function PersonName({ name, gender }: { name: string; gender: Gender }) {
  return (
    <span className={styles.name}>
      <span className={styles[gender]} aria-label={gender}>{gender === 'man' ? '♂' : '♀'}</span> {name}
    </span>
  );
}

function ThingArt({ thing, color }: { thing: 'bag' | 'ball' | 'cup'; color: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true">
      {thing === 'bag' && (
        <g stroke="#fff" strokeWidth="2">
          <path d="M15 20v-5a9 9 0 0 1 18 0v5" fill="none" stroke={color} strokeWidth="5" />
          <path d="M6 18h36l3 27H3z" fill={color} />
        </g>
      )}
      {thing === 'ball' && (
        <g>
          <circle cx="24" cy="24" r="21" fill={color} />
          <path d="M6 14q18 12 36 0M6 34q18-12 36 0" stroke="#fff" strokeWidth="3" fill="none" />
        </g>
      )}
      {thing === 'cup' && (
        <g>
          <path d="M34 16h5a7 7 0 0 1 0 16h-5" stroke={color} strokeWidth="5" fill="none" />
          <path d="M5 9h30v26a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8z" fill={color} />
        </g>
      )}
    </svg>
  );
}

const AFTER_ANSWER_MS = 2200;
const AFTER_CLUE_MS = 2800;
const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Text = { en: HINT_EN, th: HINT_TH };
const GENDER_TEXT: Record<Gender, Text> = {
  man: { en: 'a man ♂', th: 'ผู้ชาย ♂' },
  woman: { en: 'a woman ♀', th: 'ผู้หญิง ♀' },
};

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🔍', '🥭', '⭐', '🚨', '🍚'];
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

/** Why a word does not fit the sentence. */
function explainChoice(choice: Word, question: Game['rounds'][number]['question']): Text {
  const { answer, noun, person, gender } = question;
  if (isOwnerWord(choice) !== isOwnerWord(answer)) {
    return noun
      ? { en: `Before “${noun}”: his or her.`, th: `หน้า ${noun} ใช้ his หรือ her` }
      : { en: `“${choice}” needs a thing after it: ${choice} bag.`, th: `หลัง ${choice} ต้องมีสิ่งของ เช่น ${choice} bag` };
  }
  const who = GENDER_TEXT[gender];
  return noun
    ? { en: `Whose ${noun}? ${person.name}’s. ${person.name} is ${who.en}.`, th: `ของใคร ของ${person.nameTh} ${person.nameTh}เป็น${who.th}` }
    : { en: `${choice} = ${GENDER_TEXT[genderOf(choice)].en}. ${person.name} is ${who.en}.`, th: `${person.nameTh}เป็น${who.th}` };
}

function DetectiveContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('he-she-his-her');
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [game, setGame] = useState<Game | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  /** The question is answered, or everybody who fits the clue is found. */
  const [solved, setSolved] = useState(false);
  /** People tapped who fit the clue. */
  const [found, setFound] = useState<string[]>([]);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps since the last right one; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  /** Any wrong tap in this phase (a clue can need two people). */
  const [phaseMissed, setPhaseMissed] = useState(false);
  const [wrongTap, setWrongTap] = useState<string | null>(null);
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
    setFound([]);
    setMisses(0);
    setPhaseMissed(false);
    setWrongTap(null);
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

  const { question, clue, matches, remaining } = round;
  const { shows } = LEVELS[levelIndex];
  const asking = phase === 'question';
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !solved;
  const cluesDone = roundIndex + (!asking && solved ? 1 : 0);
  /** The second clue about a thief leaves one person: caught. */
  const caught = rounds.slice(0, cluesDone).filter((item) => item.matches.length === 1).map((item) => item.matches[0]);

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
    if (!phaseMissed) setFirstTry((count) => count + 1);
    setSolved(true);
    setWrongTap(null);
  }

  function markWrong(id: string, line: Text): void {
    if (!phaseMissed) recordAnswer(false);
    setPhaseMissed(true);
    setMisses((count) => count + 1);
    setMessage({ ...line, ok: false });
    setWrongTap(id);
    later(() => setWrongTap(null), 500);
  }

  function choose(word: Word): void {
    if (solved) return;
    if (word !== question.answer) {
      markWrong(word, explainChoice(word, question));
      return;
    }
    markRight();
    setMessage({ en: 'Yes! You win a clue!', th: 'ถูกต้อง! ได้คำใบ้ 1 ข้อ', ok: true });
    later(() => startPhase('clue', roundIndex), AFTER_ANSWER_MS);
  }

  function tapSuspect(suspect: Suspect): void {
    if (solved || levelDone || found.includes(suspect.name)) return;
    if (!matches.includes(suspect.name)) {
      const own = traitText(suspect.gender, clue.trait, suspect);
      const word = clueText(clue).en.split(' ')[0] as Word;
      markWrong(
        suspect.name,
        suspect.gender !== clue.gender
          ? {
              en: `${word} = ${GENDER_TEXT[clue.gender].en}. ${suspect.name} is ${GENDER_TEXT[suspect.gender].en}.`,
              th: `${word} ใช้กับ${GENDER_TEXT[clue.gender].th} แต่${suspect.nameTh}เป็น${GENDER_TEXT[suspect.gender].th}`,
            }
          : { en: `Not ${suspect.name}. ${own.en}`, th: `ไม่ใช่${suspect.nameTh} ${own.th}` },
      );
      return;
    }
    const next = [...found, suspect.name];
    setFound(next);
    setMisses(0);
    if (next.length < matches.length) {
      setMessage({ en: `Yes, ${suspect.name}! Who else?`, th: `ใช่ ${suspect.nameTh}! มีใครอีก`, ok: true });
      return;
    }
    markRight();
    setMessage(
      matches.length === 1
        ? { en: `You caught ${suspect.name}!`, th: `จับ${suspect.nameTh}ได้แล้ว!`, ok: true }
        : { en: `Good! ${next.join(' or ')}: one is a thief.`, th: 'เยี่ยม! หนึ่งในสองคนนี้เป็นขโมย', ok: true },
    );
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startPhase('question', roundIndex + 1);
    }, AFTER_CLUE_MS);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  const prompt: Text = asking
    ? roundIndex === 0
      ? { en: 'Two thieves: a man and a woman!', th: 'ขโมยสองคน ชายหนึ่ง หญิงหนึ่ง! เลือกคำให้ถูก' }
      : { en: 'Choose the word to win a clue.', th: 'เลือกคำให้ถูก แล้วได้คำใบ้ 1 ข้อ' }
    : matches.length === 1
      ? { en: 'Who is the thief? Tap 1 person.', th: 'ใครเป็นขโมย แตะ 1 คน' }
      : { en: 'Who can it be? Tap 2 people.', th: 'เป็นใครได้บ้าง แตะ 2 คน' };
  const status: Text = levelDone
    ? { en: `${firstTry} of ${rounds.length * 2} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length * 2}` }
    : hint
      ? HINT_LINE
      : message ?? prompt;
  const statusTone = levelDone || message?.ok ? shared.statusOk : message && !hint ? shared.statusError : '';
  const text: Text = asking
    ? { en: `This is ${question.person.name}. ${question.answer} ${question.rest}`, th: question.th }
    : clueText(clue);
  // The Thai line would give the answer away, so it only comes after a wrong tap.
  const showThai = solved || (!asking && phaseMissed);
  const mood = (id: string, isAnswer: boolean) =>
    `${wrongTap === id ? shared.wiggle : ''} ${hint && isAnswer ? hintStyles.shine : ''}`;

  function renderPicture(picture: Picture) {
    if (picture.kind === 'fact') return <span className={styles.thing} aria-hidden="true">{picture.emoji}</span>;
    if (picture.kind === 'thing') {
      return (
        <span className={styles.thing}>
          <ThingArt thing={picture.thing} color={COLORS[picture.color].hex} />
        </span>
      );
    }
    const gender: Gender = question.gender === 'man' ? 'woman' : 'man';
    return (
      <>
        <span className={styles.relation}>{picture.relation} →</span>
        <span className={styles.card}>
          <span className={styles.face}>
            <Person side={1} look={lookOf(picture.other, gender, look?.seed ?? 0, 'none', '#7d8f99')} />
          </span>
          <PersonName name={picture.other.name} gender={gender} />
        </span>
      </>
    );
  }

  return (
    <main className={shared.page} data-place={look.palette}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/phuket" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>Phuket Detective</h1>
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
              {lessonComplete ? 'Case closed!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'ปิดคดีได้แล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={shared.workspace} aria-label="Phuket detective game">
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
            <span aria-hidden="true">{look.stolen.emoji}</span> Who took the {look.stolen.en}? · <span lang="th">ใครขโมย</span>
          </span>
          <span className={shared.pips} role="img" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((_, index) => (
              <span
                key={index}
                className={`${shared.pip} ${index < cluesDone ? shared.pipDone : ''} ${index === roundIndex && !levelDone ? shared.pipCurrent : ''}`}
              />
            ))}
          </span>
        </div>

        <div className={styles.talk}>
          <span className={styles.detective} aria-hidden="true">🕵️</span>
          <div className={`${styles.bubble} ${solved ? styles.bubbleRight : ''}`}>
            <p className={styles.sentence}>
              {asking ? (
                <>
                  This is {question.person.name}.{' '}
                  <span className={`${styles.gap} ${solved ? styles.gapFilled : ''}`}>{solved ? question.answer : '?'}</span>{' '}
                  {question.rest}
                </>
              ) : (
                text.en
              )}
              {showThai && <span lang="th">{text.th}</span>}
            </p>
            {/* Extra only: nothing is read aloud unless the learner asks for it. */}
            {(!asking || solved) && (
              <button type="button" className={styles.hear} aria-label="Hear it · ฟัง" onClick={() => speak(text.en)}>
                🔊
              </button>
            )}
          </div>
        </div>

        <div className={styles.board} data-board={look.board}>
          {asking ? (
            <div className={styles.picture}>
              <span className={styles.card}>
                <span className={styles.face}>
                  <Person side={0} look={lookOf(question.person, question.gender, look.seed, 'none', '#4aa79a')} />
                </span>
                <PersonName name={question.person.name} gender={question.gender} />
              </span>
              {renderPicture(question.picture)}
            </div>
          ) : (
            <div className={styles.suspects}>
              {game.suspects.map((suspect) => {
                const { name, gender } = suspect;
                const fitting = found.includes(name);
                const isCaught = caught.includes(name);
                const out = !remaining.includes(name) || (solved && gender === clue.gender && !matches.includes(name));
                return (
                  <button
                    key={name}
                    type="button"
                    className={`${styles.card} ${isCaught ? styles.cardCaught : fitting ? styles.cardFits : ''} ${out ? styles.cardOut : ''} ${mood(name, matches.includes(name) && !fitting)}`}
                    aria-label={`${name}, ${gender}: ${shows.map((trait) => traitText(gender, trait, suspect).en).join(' ')}`}
                    disabled={out || solved || fitting}
                    onClick={() => tapSuspect(suspect)}
                  >
                    <span className={styles.face}>
                      <Person
                        side={0}
                        look={lookOf(suspect, gender, look.seed, shows.includes('extra') ? suspect.extra : 'none', shows.includes('shirt') ? COLORS[suspect.shirt].hex : '#8aa0ab')}
                      />
                    </span>
                    <PersonName name={name} gender={gender} />
                    {shows.includes('pet') && <span className={styles.pet} aria-hidden="true">{PETS[suspect.pet].emoji}</span>}
                    {shows.includes('bag') && (
                      <span className={styles.bag}>
                        <ThingArt thing="bag" color={COLORS[suspect.bag].hex} />
                      </span>
                    )}
                    {(isCaught || fitting) && <span className={styles.stamp} aria-hidden="true">{isCaught ? look.stolen.emoji : '✓'}</span>}
                  </button>
                );
              })}
            </div>
          )}
        </div>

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
              {question.options.map((word) => (
                <button
                  key={word}
                  type="button"
                  className={`${shared.choice} ${mood(word, word === question.answer)}`}
                  disabled={solved}
                  onClick={() => choose(word)}
                >
                  {word}
                </button>
              ))}
            </div>
          )
        )}
      </section>
    </main>
  );
}

export default function Detective() {
  return (
    <>
      <DetectiveContent />
      <GameStatsFooter game="pattaya" totalLessons={PHUKET_LESSON_COUNT} />
    </>
  );
}
