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
import styles from './IslandDay.module.css';
import {
  LEVELS,
  TIMES,
  formOf,
  groupName,
  isSingle,
  makeGame,
  pronounOf,
  sentence,
  type Game,
  type Group,
  type Person as Islander,
  type Question,
  type Verb,
} from './routines';
import { shuffle, type Text } from '../lesson-3/suspects';

type Message = Text & { ok: boolean };
/** Each round: a picture question wins a note, then the note is carried out. */
type Phase = 'question' | 'note';

/** Page colours (Beach Talk's) and island, random for every level played. */
const PALETTES = ['morning', 'sunset', 'pier', 'night', 'cafe'];
const ISLANDS = [
  { en: 'Monkey Island', th: 'เกาะลิง', emoji: '🐒' },
  { en: 'Coconut Island', th: 'เกาะมะพร้าว', emoji: '🥥' },
  { en: 'Turtle Island', th: 'เกาะเต่า', emoji: '🐢' },
  { en: 'Crab Island', th: 'เกาะปู', emoji: '🦀' },
];
const HAIR_COLORS = ['#2b1c16', '#5a3420', '#15151c', '#8a5a2b'];
const SKINS = ['#f2c79b', '#d99f6c', '#b97a4b', '#f7d9b8'];
const SHIRTS = ['#e2574c', '#2f86e0', '#f0a92e', '#3aa76d', '#8a5fd0'];
const EXTRAS: PersonLook['extra'][] = ['none', 'hat', 'flower', 'glasses'];

type Look = { palette: string; island: (typeof ISLANDS)[number]; seed: number };

function randomLook(previous: Look | null): Look {
  return {
    palette: shuffle(PALETTES.filter((palette) => palette !== previous?.palette))[0],
    island: shuffle(ISLANDS.filter((island) => island !== previous?.island))[0],
    seed: Math.floor(Math.random() * 60),
  };
}

/** The place in the cast gives the look, so nobody in a game has the same shirt, skin or hat. */
function lookOf({ name, nameTh, gender }: Islander, cast: Islander[], seed: number): PersonLook {
  const number = cast.findIndex((person) => person.name === name) + seed;
  return {
    name,
    nameTh,
    hair: gender === 'man' ? (number % 2 ? 'short' : 'curly') : number % 2 ? 'long' : 'bun',
    hairColor: HAIR_COLORS[number % 4],
    skin: SKINS[(number * 3 + 1) % 4],
    shirt: SHIRTS[number % 5],
    extra: EXTRAS[(number + 2) % 4],
  };
}

const AFTER_ANSWER_MS = 2200;
const AFTER_NOTE_MS = 2800;
const REPLAY_MS = 1900;
const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Text = { en: HINT_EN, th: HINT_TH };

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['☀️', '🌙', '⭐', '🏝️', '🌺'];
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

const capital = (text: string) => text[0].toUpperCase() + text.slice(1);

/** The rule for this subject: "Mali = one person: eats, with -s." */
function rule({ subject, verb }: Question): Text {
  const who = capital(subject.en);
  if (subject.single) return { en: `${who} = one person: ${verb.s}.`, th: `${subject.th} = คนเดียว ใช้ ${verb.s}` };
  if (subject.en === 'I') return { en: `With I: ${verb.base}, no -s.`, th: `I ใช้ ${verb.base} ไม่เติม s` };
  return { en: `${who} = two people: ${verb.base}.`, th: `${subject.th} = สองคน ใช้ ${verb.base}` };
}

/** Why a verb form does not fit. */
function explainChoice(choice: string, question: Question): Text {
  const { verb, subject } = question;
  if (choice === verb.wrong) {
    return choice.endsWith('ing')
      ? { en: `“${choice}” needs am, is or are.`, th: `${choice} ต้องมี am, is หรือ are นำหน้า` }
      : { en: `“${choice}” is not a word. Look at the end.`, th: `ไม่มีคำว่า ${choice} ดูท้ายคำให้ดี` };
  }
  const who = capital(subject.en);
  if (subject.single) return { en: `${who} is one person: add an -s sound.`, th: `${subject.th}คนเดียว ท้ายคำต้องมี s` };
  return subject.en === 'I'
    ? { en: 'With I: no -s.', th: 'I ไม่ต้องเติม s' }
    : { en: `${who} = two people: no -s.`, th: `${subject.th} สองคน ไม่ต้องเติม s` };
}

/** Why it is not this person. */
function explainWho(level: number, group: Group, verb: Verb): Text {
  const single = isSingle(group);
  const { kind } = LEVELS[level];
  if (kind === 'names') return { en: `The note says ${groupName(group).en}.`, th: `ในโน้ตคือ${groupName(group).th}` };
  if (kind === 'pronouns') {
    const word = pronounOf(group).en;
    if (!single) return { en: '“They” = two people.', th: 'they = สองคน' };
    return word === 'he' ? { en: '“He” = one man.', th: 'he = ผู้ชายคนเดียว' } : { en: '“She” = one woman.', th: 'she = ผู้หญิงคนเดียว' };
  }
  const form = formOf(verb, single);
  return single
    ? { en: `“${form}” ends in -s: one person.`, th: `${form} ลงท้ายด้วย s = คนเดียว` }
    : { en: `“${form}” has no -s: two people.`, th: `${form} ไม่มี s = สองคน` };
}

function Faces({ people, cast, seed }: { people: Islander[]; cast: Islander[]; seed: number }) {
  return (
    <span className={styles.faces}>
      {people.map((person, index) => (
        <span key={person.name} className={styles.face}>
          <Person side={index === 0 ? 0 : 1} look={lookOf(person, cast, seed)} />
        </span>
      ))}
    </span>
  );
}

function IslandDayContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('present-simple');
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [game, setGame] = useState<Game | null>(null);
  const [look, setLook] = useState<Look | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  /** The question is answered, or the note is carried out. */
  const [solved, setSolved] = useState(false);
  /** The right person is chosen; now the place is asked for. */
  const [picked, setPicked] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** The part of the day that plays back after the last round. */
  const [replay, setReplay] = useState<number | null>(null);
  /** Wrong taps on this step; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  /** Any wrong tap in this phase (a note has two steps). */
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
    setPicked(false);
    setMisses(0);
    setPhaseMissed(false);
    setWrongTap(null);
    setMessage(null);
  }

  function startLevel(index: number): void {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
    setDrops(null);
    setReplay(null);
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

  const { question, group, verb } = round;
  const { kind } = LEVELS[levelIndex];
  const cast = [...game.groups.flatMap((item) => item.people), ...rounds.flatMap((item) => item.question.subject.people)];
  const asking = phase === 'question';
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !solved;
  const notesDone = roundIndex + (!asking && solved ? 1 : 0);
  /** The time shown on the island: this round's, or the one that plays back. */
  const time = replay ?? roundIndex;

  function finishLevel(): void {
    setLevelDone(true);
    // The whole day plays back, then the celebration.
    TIMES.forEach((_, index) => later(() => setReplay(index), index * REPLAY_MS));
    later(() => {
      setReplay(null);
      setDrops(makeDrops());
    }, TIMES.length * REPLAY_MS);
    later(() => setDrops(null), TIMES.length * REPLAY_MS + CELEBRATION_MS);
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

  function choose(form: string): void {
    if (solved) return;
    if (form !== question.answer) {
      markWrong(form, explainChoice(form, question));
      return;
    }
    markRight();
    const why = rule(question);
    setMessage({ en: `Yes! ${why.en}`, th: `ถูกต้อง! ${why.th}`, ok: true });
    later(() => startPhase('note', roundIndex), AFTER_ANSWER_MS);
  }

  function tapGroup(tapped: Group): void {
    if (solved || picked) return;
    if (tapped.id !== group.id) {
      markWrong(tapped.id, explainWho(levelIndex, group, verb));
      return;
    }
    setPicked(true);
    setMisses(0);
    setMessage(null);
  }

  function tapPlace(place: Verb): void {
    if (solved || !picked || levelDone) return;
    if (place.base !== verb.base) {
      markWrong(place.base, { en: `Not “${place.label}”. Read the note again.`, th: 'ไม่ใช่ที่นี่ อ่านโน้ตอีกครั้ง' });
      return;
    }
    markRight();
    setMessage({ en: `Great! ${capital(TIMES[roundIndex].id)} is ready.`, th: `เยี่ยม! ${TIMES[roundIndex].th}พร้อมแล้ว`, ok: true });
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startPhase('question', roundIndex + 1);
    }, AFTER_NOTE_MS);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  /** The note of a round. In One or two? the name stays hidden until `reveal`. */
  function noteOf(index: number, reveal: boolean): Text {
    const item = rounds[index];
    const name = groupName(item.group);
    const who = kind === 'names' ? name : kind === 'pronouns' && replay === null ? pronounOf(item.group) : reveal ? name : null;
    return sentence(index, who, item.verb, isSingle(item.group));
  }

  const prompt: Text = asking
    ? roundIndex === 0
      ? { en: 'Plan an island day! Choose a verb.', th: 'มาวางแผนหนึ่งวันบนเกาะ! เลือกคำกริยา' }
      : { en: 'Choose the verb to win a note.', th: 'เลือกคำกริยาให้ถูก แล้วได้โน้ต 1 ใบ' }
    : picked
      ? { en: 'Where? Tap the place on the island.', th: 'ที่ไหน แตะที่บนเกาะ' }
      : kind === 'hidden'
        ? { en: 'One person or two? Look at the verb.', th: 'คนเดียวหรือสองคน ดูที่คำกริยา' }
        : { en: 'Who does it? Tap below.', th: 'ใครทำ แตะด้านล่าง' };
  const status: Text = replay !== null
    ? { en: 'Your day on the island!', th: 'หนึ่งวันบนเกาะของคุณ!' }
    : levelDone
      ? { en: `${firstTry} of ${rounds.length * 2} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length * 2}` }
      : hint
        ? HINT_LINE
        : message ?? prompt;
  const statusTone = levelDone || message?.ok ? shared.statusOk : message && !hint ? shared.statusError : '';
  const text = asking
    ? sentence(roundIndex, question.subject, question.verb, question.subject.single)
    : noteOf(time, solved);
  const form = asking ? question.answer : formOf(rounds[time].verb, isSingle(rounds[time].group));
  const cutAt = text.en.indexOf(` ${form} `) + 1;
  // The Thai line would give the place away, so it only comes after a wrong tap.
  const showThai = solved || (!asking && phaseMissed);
  const mood = (id: string, isAnswer: boolean) =>
    `${wrongTap === id ? shared.wiggle : ''} ${hint && isAnswer ? hintStyles.shine : ''}`;

  return (
    <main className={shared.page} data-place={look.palette}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/phuket" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>Island Day</h1>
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
              {lessonComplete ? 'Beautiful days!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'ครบทุกด่านแล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={shared.workspace} aria-label="Island day game">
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
            <span aria-hidden="true">{look.island.emoji}</span> {look.island.en} · <span lang="th">{look.island.th}</span>
          </span>
          <span className={styles.times} role="img" aria-label={`${capital(TIMES[roundIndex].id)}: part ${roundIndex + 1} of ${rounds.length}`}>
            {TIMES.map((item, index) => (
              <span
                key={item.id}
                className={`${styles.time} ${index < notesDone ? styles.timeDone : ''} ${index === time && (!levelDone || replay !== null) ? styles.timeNow : ''}`}
              >
                <span>{item.emoji}</span>
              </span>
            ))}
          </span>
        </div>

        <div className={styles.talk}>
          <span className={styles.guide} aria-hidden="true">{asking ? '🦜' : '📝'}</span>
          <div className={`${styles.bubble} ${solved ? styles.bubbleRight : ''}`}>
            <p className={styles.sentence}>
              {text.en.slice(0, cutAt)}
              {asking ? (
                <span className={`${styles.gap} ${solved ? styles.gapFilled : ''}`}>{solved ? form : '?'}</span>
              ) : (
                <span className={styles.verb}>{form}</span>
              )}
              {text.en.slice(cutAt + form.length)}
              {showThai && <span lang="th">{text.th}</span>}
            </p>
            {/* Extra only: nothing is read aloud unless the learner asks for it. */}
            {(!asking || solved) && (
              <button type="button" className={styles.hear} aria-label="Hear it · ฟัง" onClick={() => speak(text.en.replace('___', 'who'))}>
                🔊
              </button>
            )}
          </div>
        </div>

        <div className={styles.stage} data-time={TIMES[time].id}>
          {asking ? (
            <div className={styles.picture}>
              <span className={styles.card}>
                <Faces people={question.subject.people} cast={cast} seed={look.seed} />
                <span className={styles.name}>{capital(question.subject.en)}</span>
              </span>
              <span className={styles.thing} aria-hidden="true">{question.verb.emoji}</span>
            </div>
          ) : (
            <div className={styles.places}>
              {game.places.map((place) => {
                const index = rounds.findIndex((item, at) => at < notesDone && item.verb.base === place.base);
                const visitors = index === -1 ? null : rounds[index].group;
                const live = replay !== null ? index === replay : !levelDone && solved && index === roundIndex;
                const open = picked && !solved && !visitors;
                return (
                  <button
                    key={place.base}
                    type="button"
                    className={`${styles.place} ${open ? styles.placeOpen : ''} ${live ? styles.placeLive : ''} ${mood(place.base, picked && place.base === verb.base)}`}
                    aria-label={place.label}
                    disabled={!open}
                    onClick={() => tapPlace(place)}
                  >
                    <span className={styles.placeEmoji} aria-hidden="true">{place.emoji}</span>
                    <span className={styles.placeLabel}>{place.label}</span>
                    {visitors && (replay === null || index <= replay) && (
                      <span className={styles.visitors} aria-hidden="true">
                        {visitors.people.map((person) => (
                          <span key={person.name}>
                            <Person side={0} look={lookOf(person, cast, look.seed)} />
                          </span>
                        ))}
                      </span>
                    )}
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
        ) : asking ? (
          <div className={styles.choices} role="group" aria-label="Choose the word">
            {question.options.map((option) => (
              <button
                key={option}
                type="button"
                className={`${shared.choice} ${mood(option, option === question.answer)}`}
                disabled={solved}
                onClick={() => choose(option)}
              >
                {option}
              </button>
            ))}
          </div>
        ) : (
          <div className={styles.groups} role="group" aria-label="Who does it?">
            {game.groups.map((item) => {
              const chosen = picked && item.id === group.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`${styles.card} ${styles.group} ${chosen ? styles.groupPicked : picked ? styles.groupOther : ''} ${mood(item.id, !picked && item.id === group.id)}`}
                  disabled={picked || solved}
                  onClick={() => tapGroup(item)}
                >
                  <Faces people={item.people} cast={cast} seed={look.seed} />
                  <span className={styles.name}>{groupName(item).en}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>
    </main>
  );
}

export default function IslandDay() {
  return (
    <>
      <IslandDayContent />
      <GameStatsFooter game="pattaya" totalLessons={PHUKET_LESSON_COUNT} />
    </>
  );
}
