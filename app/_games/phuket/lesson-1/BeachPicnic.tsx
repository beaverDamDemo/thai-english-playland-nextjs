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
import Person, { type Hair, type PersonLook } from '../../the-golden-baht-casino/lesson-1/Person';
import styles from './BeachPicnic.module.css';
import {
  LEVELS,
  isFirstPerson,
  isOwnerWord,
  makeGame,
  personFor,
  questionParts,
  questionText,
  shuffle,
  type Game,
  type Item,
  type Pronoun,
  type Side,
  type Text,
} from './picnic';

type Message = Text & { ok: boolean };
/** Each round: a picture question wins a move, then a note says what to do. */
type Phase = 'question' | 'move';

/** Where the picnic is: random for every level played. `palette` picks Beach Talk's colours. */
const PLACES = [
  { palette: 'morning', title: 'Kata Beach', titleTh: 'หาดกะตะ', icon: '🏖️' },
  { palette: 'sunset', title: 'Sunset picnic', titleTh: 'ปิกนิกยามเย็น', icon: '🌅' },
  { palette: 'pier', title: 'Island picnic', titleTh: 'ปิกนิกบนเกาะ', icon: '🏝️' },
  { palette: 'night', title: 'Night picnic', titleTh: 'ปิกนิกยามค่ำ', icon: '🌙' },
  { palette: 'cafe', title: 'Palm beach', titleTh: 'หาดต้นปาล์ม', icon: '🌴' },
] as const;
const NAMES: Array<{ name: string; nameTh: string; hairs: Hair[] }> = [
  { name: 'Nok', nameTh: 'นก', hairs: ['long', 'bun'] },
  { name: 'Mali', nameTh: 'มะลิ', hairs: ['long', 'bun'] },
  { name: 'Anna', nameTh: 'แอนนา', hairs: ['long', 'bun'] },
  { name: 'Lek', nameTh: 'เล็ก', hairs: ['short', 'curly'] },
  { name: 'Ben', nameTh: 'เบน', hairs: ['short', 'curly'] },
  { name: 'Tom', nameTh: 'ทอม', hairs: ['short', 'curly'] },
];
/** The left person is always blue and the right one orange, like their things. */
const SHIRTS = ['#2f86e0', '#f08128'];
const HAIR_COLORS = ['#2b1c16', '#5a3420', '#15151c', '#8a5a2b'];
const SKINS = ['#f2c79b', '#d99f6c', '#b97a4b', '#f7d9b8'];
const SIDES: Side[] = [0, 1];

type Scene = { place: (typeof PLACES)[number]; people: [PersonLook, PersonLook]; pattern: number };

function randomScene(previous: Scene | null): Scene {
  const names = shuffle(NAMES);
  const hairColors = shuffle(HAIR_COLORS);
  const skins = shuffle(SKINS);
  const extras = shuffle<PersonLook['extra']>(['none', 'hat', 'flower', 'glasses']);
  const person = (side: Side): PersonLook => ({
    name: names[side].name,
    nameTh: names[side].nameTh,
    hair: shuffle(names[side].hairs)[0],
    hairColor: hairColors[side],
    skin: skins[side],
    shirt: SHIRTS[side],
    extra: extras[side],
  });
  return {
    place: shuffle(PLACES.filter((place) => place !== previous?.place))[0],
    people: [person(0), person(1)],
    pattern: Math.floor(Math.random() * 3),
  };
}

const AFTER_ANSWER_MS = 2200;
const AFTER_MOVE_MS = 2800;
const CELEBRATION_MS = 3200;
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Text = { en: HINT_EN, th: HINT_TH };

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🍦', '🌊', '⭐', '🥥', '🐚'];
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

/** Who a word means now: "my = Nok’s. Nok is talking." */
function explainWord(word: Pronoun, speaker: Side, people: Scene['people']): Text {
  const talker = people[speaker];
  const person = people[personFor(word, speaker)];
  const owner = isOwnerWord(word);
  return {
    en: `${word} = ${person.name}${owner ? '’s' : ''}. ${talker.name} is talking${isFirstPerson(word) ? '' : ` to ${person.name}`}.`,
    th: `${word} = ${owner ? 'ของ' : ''}${person.nameTh} เพราะ${talker.nameTh}กำลังพูด${isFirstPerson(word) ? '' : `กับ${person.nameTh}`}`,
  };
}

/** Why a word does not fit the sentence. */
function explainChoice(choice: Pronoun, answer: Pronoun, thing: string, speaker: Side, people: Scene['people']): Text {
  if (isOwnerWord(choice) === isOwnerWord(answer)) return explainWord(choice, speaker, people);
  return isOwnerWord(answer)
    ? { en: `Before a thing (${thing}): my or your.`, th: 'หน้าสิ่งของ ใช้ my หรือ your' }
    : { en: `“${choice}” needs a thing after it: ${choice} hat.`, th: `หลัง ${choice} ต้องมีสิ่งของ เช่น ${choice} hat` };
}

function BeachPicnicContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('pronouns');
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [game, setGame] = useState<Game | null>(null);
  const [scene, setScene] = useState<Scene | null>(null);
  const [roundIndex, setRoundIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('question');
  /** The question is answered, or the move is made. */
  const [solved, setSolved] = useState(false);
  /** The right thing is picked up; now the person is asked for. */
  const [picked, setPicked] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps on this step; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  /** Any wrong tap in this phase (a move can have two steps). */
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
    setLevelIndex(index);
    setGame(makeGame(index));
    setScene(randomScene);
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
  if (!game || !round || !scene) return <LessonStateLoading error={loadError} />;

  const { question, move } = round;
  const { people } = scene;
  const asking = phase === 'question';
  const speaker = asking ? question.speaker : move.speaker;
  const target = game.items.find((item) => item.id === move.itemId) as Item;
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !solved;
  const movesDone = roundIndex + (!asking && solved ? 1 : 0);
  const deliveries = rounds.slice(0, movesDone).map((done) => done.move);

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

  function choose(word: Pronoun): void {
    if (solved) return;
    if (word !== question.answer) {
      markWrong(word, explainChoice(word, question.answer, question.thing.en, speaker, people));
      return;
    }
    markRight();
    const why = explainWord(word, speaker, people);
    setMessage({ en: `Yes! ${why.en}`, th: `ถูกต้อง! ${why.th}`, ok: true });
    later(() => startPhase('move', roundIndex), AFTER_ANSWER_MS);
  }

  function finishMove(): void {
    const { name, nameTh } = people[move.to];
    markRight();
    setMessage({ en: `Great! ${name} has the ${target.thing.en}.`, th: `เยี่ยม! ${nameTh}ได้${target.thing.th}แล้ว`, ok: true });
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startPhase('question', roundIndex + 1);
    }, AFTER_MOVE_MS);
  }

  function tapItem(item: Item): void {
    if (solved || picked || levelDone) return;
    if (item.id !== target.id) {
      markWrong(
        item.id,
        item.thing.en !== target.thing.en || target.owner === null
          ? { en: `Not the ${item.thing.en}. Read the note again.`, th: `ไม่ใช่${item.thing.th} อ่านอีกครั้ง` }
          : explainWord(target.owner === speaker ? 'my' : 'your', speaker, people),
      );
      return;
    }
    if (!move.asksPerson) {
      finishMove();
      return;
    }
    setPicked(true);
    setMisses(0);
    setMessage(null);
  }

  function tapPerson(side: Side): void {
    if (solved || !picked) return;
    if (side !== move.to) {
      markWrong(`person-${side}`, explainWord(move.to === speaker ? 'me' : 'you', speaker, people));
      return;
    }
    finishMove();
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  const prompt: Text = asking
    ? roundIndex === 0
      ? { en: 'A big wave! Choose the right word.', th: 'คลื่นซัดของปนกันหมด! เลือกคำให้ถูก' }
      : { en: 'Choose the word to win a move.', th: 'เลือกคำให้ถูก แล้วได้ย้ายของ 1 ครั้ง' }
    : picked
      ? { en: 'Who gets it? Tap the person.', th: 'ใครได้ของชิ้นนี้ แตะที่คนนั้น' }
      : { en: `${people[speaker].name} is talking. Tap the right thing.`, th: `${people[speaker].nameTh}กำลังพูด แตะของให้ถูก` };
  const status: Text = levelDone
    ? { en: `${firstTry} of ${rounds.length * 2} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length * 2}` }
    : hint
      ? HINT_LINE
      : message ?? prompt;
  const statusTone = levelDone || message?.ok ? shared.statusOk : message && !hint ? shared.statusError : '';
  const [before, after] = questionParts(question);
  const text = asking ? questionText(question) : move.note;
  // The Thai line would give the answer away, so it only comes after a wrong tap.
  const showThai = solved || (!asking && phaseMissed);
  const mood = (id: string, isAnswer: boolean) =>
    `${wrongTap === id ? shared.wiggle : ''} ${hint && isAnswer ? hintStyles.shine : ''}`;

  return (
    <main className={shared.page} data-place={scene.place.palette}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/phuket" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={shared.headerTitle}>Beach Picnic</h1>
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
              {lessonComplete ? 'The picnic is saved!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'ปิกนิกเรียบร้อยแล้ว!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={shared.workspace} aria-label="Beach picnic game">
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
            <span aria-hidden="true">{scene.place.icon}</span> {scene.place.title} · <span lang="th">{scene.place.titleTh}</span>
          </span>
          <span className={shared.pips} role="img" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((_, index) => (
              <span
                key={index}
                className={`${shared.pip} ${index < movesDone ? shared.pipDone : ''} ${index === roundIndex && !levelDone ? shared.pipCurrent : ''}`}
              />
            ))}
          </span>
        </div>

        <div className={styles.scene}>
          <div
            key={`${phase}-${roundIndex}`}
            className={`${shared.bubble} ${solved ? shared.bubbleRight : ''} ${styles.words}`}
            data-side={speaker}
          >
            <p className={styles.sentence}>
              {asking ? (
                <>
                  {before}{' '}
                  <span className={`${styles.gap} ${solved ? styles.gapFilled : ''}`}>{solved ? question.answer : '?'}</span>
                  {after === '.' ? '.' : ` ${after}`}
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

          <div className={styles.people}>
            {SIDES.map((side) => {
              const person = people[side];
              const active = picked && !solved;
              return (
                <button
                  key={side}
                  type="button"
                  data-owner={side}
                  className={`${styles.person} ${active ? styles.personActive : ''} ${mood(`person-${side}`, picked && side === move.to)}`}
                  aria-label={person.name}
                  disabled={!active}
                  onClick={() => tapPerson(side)}
                >
                  <span className={styles.figure}>
                    <Person look={person} side={side} mouthClass={side === speaker && !levelDone ? shared.talking : undefined} />
                  </span>
                  <span className={styles.name}>
                    {person.name} <span lang="th">{person.nameTh}</span>
                  </span>
                  <span className={styles.has} aria-hidden="true">
                    {deliveries
                      .filter((delivery) => delivery.to === side)
                      .map((delivery) => (
                        <span key={delivery.itemId}>{game.items.find((item) => item.id === delivery.itemId)?.thing.emoji}</span>
                      ))}
                    {levelDone && <span>🍦</span>}
                  </span>
                </button>
              );
            })}
          </div>

          <div className={styles.blanket} data-pattern={scene.pattern}>
            {asking ? (
              <div className={styles.picture}>
                <span className={styles.big} data-owner={isOwnerWord(question.answer) ? question.person : undefined}>
                  <span className={styles.emoji} aria-hidden="true">{question.thing.emoji}</span>
                  <span className={styles.tag}>
                    {isOwnerWord(question.answer) ? people[question.person].name : question.thing.en}
                  </span>
                </span>
                {!isOwnerWord(question.answer) && (
                  <>
                    <span className={styles.arrow} aria-label="goes to">→</span>
                    <span className={styles.getter} data-owner={question.person}>{people[question.person].name}</span>
                  </>
                )}
              </div>
            ) : (
              <div className={`${styles.items} ${game.items.length === 4 ? styles.itemsWide : ''}`}>
                {game.items.map((item) => {
                  const gone = deliveries.some((delivery) => delivery.itemId === item.id);
                  const isTarget = item.id === target.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-owner={item.owner ?? undefined}
                      className={`${styles.item} ${gone ? styles.itemGone : ''} ${picked && isTarget ? styles.itemPicked : ''} ${mood(item.id, !picked && isTarget)}`}
                      aria-label={item.owner === null ? item.thing.en : `${people[item.owner].name}: ${item.thing.en}`}
                      disabled={gone || picked || solved}
                      onClick={() => tapItem(item)}
                    >
                      <span className={styles.emoji} aria-hidden="true">{item.thing.emoji}</span>
                      <span className={styles.tag}>{item.owner === null ? item.thing.en : people[item.owner].name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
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

export default function BeachPicnic() {
  return (
    <>
      <BeachPicnicContent />
      <GameStatsFooter game="pattaya" totalLessons={PHUKET_LESSON_COUNT} />
    </>
  );
}
