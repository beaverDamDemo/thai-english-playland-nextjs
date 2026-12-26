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
import { CASINO_LESSON_COUNT } from '@/app/_games/curriculum';
import Person, { type Extra, type Hair, type PersonLook } from './Person';
import styles from './BeachTalk.module.css';
import {
  LEVELS,
  STARTERS,
  fullSentence,
  makeRounds,
  makeTiles,
  sentenceParts,
  shortSentence,
  shuffle,
  starterFor,
  thaiSentence,
  thaiWord,
  type Round,
  type Side,
  type Starter,
} from './talk';

type Line = { en: string; th: string };
type Message = Line & { ok: boolean };

/** Where the two people meet: a random place for every level played. */
const PLACES = [
  { id: 'morning', title: 'Kata Beach', titleTh: 'หาดกะตะ', icon: '🏖️', decor: ['⛅', '⛵', '🌴'] },
  { id: 'sunset', title: 'Sunset Beach', titleTh: 'หาดยามเย็น', icon: '🌅', decor: ['🕊️', '🛶', '🌴'] },
  { id: 'pier', title: 'Boat Pier', titleTh: 'ท่าเรือ', icon: '⚓', decor: ['☁️', '🚤', '🐠'] },
  { id: 'night', title: 'Night Beach', titleTh: 'ชายหาดยามค่ำ', icon: '🏮', decor: ['🌙', '🏮', '🦀'] },
  { id: 'cafe', title: 'Beach Café', titleTh: 'คาเฟ่ริมหาด', icon: '🥥', decor: ['☀️', '🪁', '🥥'] },
] as const;

const NAMES: Array<{ name: string; nameTh: string; hairs: Hair[] }> = [
  { name: 'Nok', nameTh: 'นก', hairs: ['long', 'bun'] },
  { name: 'Mali', nameTh: 'มะลิ', hairs: ['long', 'bun', 'curly'] },
  { name: 'Anna', nameTh: 'แอนนา', hairs: ['long', 'bun', 'curly'] },
  { name: 'Lek', nameTh: 'เล็ก', hairs: ['short', 'curly'] },
  { name: 'Ben', nameTh: 'เบน', hairs: ['short', 'curly'] },
  { name: 'Tom', nameTh: 'ทอม', hairs: ['short', 'curly'] },
];
const HAIR_COLORS = ['#2b1b17', '#4a2c1a', '#8a5a2b', '#1c1c28'];
const SKINS = ['#f6cfa8', '#e5b083', '#c98d5e', '#9c6540'];
const SHIRTS = ['#e4572e', '#2a7de1', '#2e9e6b', '#8e5bd0', '#e0a100', '#d6457f'];
const EXTRAS: Extra[] = ['none', 'hat', 'flower', 'glasses'];

type Place = (typeof PLACES)[number];
type Scene = { place: Place; people: [PersonLook, PersonLook] };

/** Two people who never share a name, hair style, shirt or extra, so they are easy to tell apart. */
function randomScene(previous?: Place): Scene {
  const names = shuffle(NAMES);
  const firstHair = shuffle(names[0].hairs)[0];
  const hairs = [firstHair, shuffle(names[1].hairs.filter((hair) => hair !== firstHair))[0]];
  const hairColors = shuffle(HAIR_COLORS);
  const skins = shuffle(SKINS);
  const shirts = shuffle(SHIRTS);
  const extras = shuffle(EXTRAS);
  const person = (index: Side): PersonLook => ({
    name: names[index].name,
    nameTh: names[index].nameTh,
    hair: hairs[index],
    hairColor: hairColors[index],
    skin: skins[index],
    shirt: shirts[index],
    extra: extras[index],
  });
  return {
    place: shuffle(PLACES.filter((place) => place !== previous))[0],
    people: [person(0), person(1)],
  };
}

/** How long a right answer stays before the next round. */
const NEXT_ROUND_MS = 2200;
const CELEBRATION_MS = 3200;
const SIDES: Side[] = [0, 1];
const [HINT_EN, HINT_TH] = HINT_TEXT.split(' · ');
const HINT_LINE: Line = { en: HINT_EN, th: HINT_TH };

type Drop = { left: number; delay: number; duration: number; size: number; spin: number; drift: number; emoji: string };

function makeDrops(): Drop[] {
  const emojis = ['🐚', '🥥', '⭐', '🐠', '🌺'];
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

/** What to do now, in English and Thai. */
function promptFor(level: number, round: Round, people: Scene['people']): Line {
  const speaker = people[round.speaker];
  if (LEVELS[level].kind === 'who') {
    return { en: `Who is ${round.fact.word}? Tap the person.`, th: `ใคร${round.fact.th} แตะที่คนนั้น` };
  }
  return round.flipped
    ? { en: `Now ${speaker.name} talks. What does ${speaker.name} say?`, th: `ถึงตา${speaker.nameTh}พูด ${speaker.nameTh}พูดว่าอะไร` }
    : { en: `${speaker.name} is talking. What does ${speaker.name} say?`, th: `${speaker.nameTh}กำลังพูด ${speaker.nameTh}พูดว่าอะไร` };
}

/** Why: "I" is the one who talks, "you" is the one who listens. */
function explainWho(level: number, round: Round, people: Scene['people']): Line {
  const speaker = people[round.speaker];
  const owner = people[round.owner];
  const aboutSpeaker = round.speaker === round.owner;
  if (LEVELS[level].kind === 'who') {
    return aboutSpeaker
      ? { en: `${speaker.name} is talking. I = ${speaker.name}`, th: `${speaker.nameTh}เป็นคนพูด I = ${speaker.nameTh}` }
      : { en: `${speaker.name} is talking to ${owner.name}. You = ${owner.name}`, th: `${speaker.nameTh}พูดกับ${owner.nameTh} You = ${owner.nameTh}` };
  }
  return aboutSpeaker
    ? { en: `${speaker.name} talks about ${speaker.name} → I am`, th: `${speaker.nameTh}พูดถึงตัวเอง ใช้ I am` }
    : { en: `${speaker.name} talks to ${owner.name} about ${owner.name} → You are`, th: `${speaker.nameTh}พูดถึง${owner.nameTh}ที่ฟังอยู่ ใช้ You are` };
}

/** Why a word tile was wrong, depending on the place it was tapped for. */
function explainTile(round: Round, slot: number, tile: string, people: Scene['people']): Line {
  const [subject, verb, word] = sentenceParts(round);
  if (slot === 0) {
    return tile === 'I' || tile === 'You'
      ? explainWho(LEVELS.length - 1, round, people)
      : { en: 'Start with I or You.', th: 'เริ่มด้วย I หรือ You' };
  }
  if (slot === 1) return { en: `${subject} → ${verb}`, th: `ใช้ ${verb} กับ ${subject}` };
  return { en: `Now the last word: ${word}`, th: `คำสุดท้าย: ${word}` };
}

function BeachTalkContent() {
  const zoneTheme = useZoneTheme();
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('i-and-you');
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() => LEVELS.map(() => false));
  const finishedLevelsRef = useRef<boolean[]>(LEVELS.map(() => false));
  const [levelIndex, setLevelIndex] = useState(0);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [roundIndex, setRoundIndex] = useState(0);
  const [scene, setScene] = useState<Scene | null>(null);
  const [tiles, setTiles] = useState<string[]>([]);
  /** Build It: how many words are in the bubble already. */
  const [placed, setPlaced] = useState(0);
  const [answered, setAnswered] = useState(false);
  const [levelDone, setLevelDone] = useState(false);
  /** Wrong taps on this choice; after two, the right answer shines. */
  const [misses, setMisses] = useState(0);
  /** Any wrong tap in this round (Build It has three choices per round). */
  const [roundMissed, setRoundMissed] = useState(false);
  const [wrongChoice, setWrongChoice] = useState<string | null>(null);
  const [message, setMessage] = useState<Message | null>(null);
  const [firstTry, setFirstTry] = useState(0);
  const [drops, setDrops] = useState<Drop[] | null>(null);
  const timers = useRef<number[]>([]);
  const nextRef = useRef<HTMLButtonElement | HTMLAnchorElement | null>(null);

  function later(fn: () => void, ms: number): void {
    timers.current.push(window.setTimeout(fn, ms));
  }

  function clearTimers(): void {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  }

  useEffect(() => {
    pingLessonOpen();
    return () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      stopSpeaking();
    };
  }, []);

  function sayRound(level: number, round: Round, people: Scene['people']): void {
    // Say It and Build It only read the question: the sentence is the answer.
    if (LEVELS[level].kind === 'who') speak([fullSentence(round), `Who is ${round.fact.word}?`]);
    else speak(`What does ${people[round.speaker].name} say?`);
  }

  function startRound(level: number, list: Round[], index: number, people: Scene['people']): void {
    setRoundIndex(index);
    setTiles(makeTiles(list[index]));
    setPlaced(0);
    setAnswered(false);
    setMisses(0);
    setRoundMissed(false);
    setWrongChoice(null);
    setMessage(null);
    sayRound(level, list[index], people);
  }

  function startLevel(index: number): void {
    clearTimers();
    setDrops(null);
    const list = makeRounds(index);
    const nextScene = randomScene(scene?.place);
    setLevelIndex(index);
    setRounds(list);
    setScene(nextScene);
    setLevelDone(false);
    setFirstTry(0);
    startRound(index, list, 0, nextScene.people);
  }

  // Rounds are random, so they are made in the browser once progress has loaded.
  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      const saved = initialState?.finishedLevels ?? LEVELS.map(() => false);
      finishedLevelsRef.current = saved;
      setFinishedLevels(saved);
      const firstOpen = saved.findIndex((done) => !done);
      setProgressLoaded(true);
      startLevel(firstOpen === -1 ? 0 : firstOpen);
    }, 0);
    return () => window.clearTimeout(timeoutId);
    // startLevel only uses setters, refs and the first scene.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded, initialState]);

  useEffect(() => {
    if (!message || message.ok) return;
    const timeoutId = window.setTimeout(() => setMessage(null), 4000);
    return () => window.clearTimeout(timeoutId);
  }, [message]);

  // On a phone the next button may sit low: bring it into view.
  useEffect(() => {
    if (!levelDone) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    nextRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
  }, [levelDone]);

  const round = rounds[roundIndex];
  if (!progressLoaded || !round || !scene) return <LessonStateLoading error={loadError} />;

  const { people, place } = scene;
  const kind = LEVELS[levelIndex].kind;
  const parts = sentenceParts(round);
  const lessonComplete = levelDone && finishedLevels.every(Boolean);
  const hint = showsHint(misses) && !answered;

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
    if (!roundMissed) setFirstTry((count) => count + 1);
    setAnswered(true);
    setWrongChoice(null);
    setMessage({ en: `${fullSentence(round)} = ${shortSentence(round)}`, th: thaiSentence(round), ok: true });
    speak(fullSentence(round));
    later(() => {
      if (roundIndex === rounds.length - 1) finishLevel();
      else startRound(levelIndex, rounds, roundIndex + 1, people);
    }, NEXT_ROUND_MS);
  }

  function markWrong(choice: string, why: Line): void {
    if (!roundMissed) recordAnswer(false);
    setRoundMissed(true);
    setMisses((count) => count + 1);
    setWrongChoice(choice);
    setMessage({ ...why, ok: false });
    later(() => setWrongChoice(null), 500);
  }

  function tapPerson(side: Side): void {
    if (answered || levelDone) return;
    if (side === round.owner) markRight();
    else markWrong(`person-${side}`, explainWho(levelIndex, round, people));
  }

  function tapStarter(starter: Starter): void {
    if (answered || levelDone) return;
    if (starter === starterFor(round)) markRight();
    else markWrong(starter, explainWho(levelIndex, round, people));
  }

  function tapTile(tile: string): void {
    if (answered || levelDone) return;
    if (tile !== parts[placed]) {
      markWrong(tile, explainTile(round, placed, tile, people));
      return;
    }
    setPlaced(placed + 1);
    setMisses(0);
    setMessage(null);
    if (placed + 1 === parts.length) markRight();
    else speak(tile);
  }

  function nextLevel(): void {
    const order = LEVELS.map((_, offset) => (levelIndex + 1 + offset) % LEVELS.length);
    const openLevel = order.find((index) => !finishedLevelsRef.current[index]);
    startLevel(openLevel ?? (levelIndex + 1) % LEVELS.length);
  }

  const status: Line = levelDone
    ? { en: `${firstTry} of ${rounds.length} right on the first try!`, th: `ถูกตั้งแต่ครั้งแรก ${firstTry} จาก ${rounds.length}` }
    : hint
      ? HINT_LINE
      : message ?? promptFor(levelIndex, round, people);
  const statusTone = levelDone || (message?.ok && !hint) ? styles.statusOk : message && !hint ? styles.statusError : '';
  const roundsDone = roundIndex + (answered || levelDone ? 1 : 0);
  // In Who? the badge would give the answer away, so it appears once the answer is right.
  const badgeShown = kind !== 'who' || answered;
  const hearButton = (
    <button className={styles.hearButton} type="button" onClick={() => sayRound(levelIndex, round, people)}>
      🔊 Hear it again · ฟังอีกครั้ง
    </button>
  );

  return (
    <main className={styles.page} data-place={place.id}>
      <header className={lessonHeaderStyles.header} data-game={zoneTheme}>
        <Link href="/zones/the-golden-baht-casino" className={lessonHeaderStyles.back}>
          <Image src="/assets/tinified/back.png" alt="Back" width={34} height={34} />
        </Link>
        <h1 className={styles.headerTitle}>Beach Talk</h1>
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
              {lessonComplete ? 'You are great!' : 'Level done!'}
              <span lang="th">{lessonComplete ? 'คุณเก่งมาก! ครบทุกด่าน!' : 'ผ่านด่านแล้ว!'}</span>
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

      <section className={styles.workspace} aria-label="Beach talk game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <ol className={styles.levels} aria-label={`Levels completed: ${finishedLevels.filter(Boolean).length} of ${LEVELS.length}`}>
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
          <span className={styles.placeSign}>
            <span aria-hidden="true">{place.icon}</span> {place.title} · <span lang="th">{place.titleTh}</span>
          </span>
          <span className={styles.pips} role="img" aria-label={`Round ${roundIndex + 1} of ${rounds.length}`}>
            {rounds.map((_, index) => (
              <span
                key={index}
                className={`${styles.pip} ${index < roundsDone ? styles.pipDone : ''} ${index === roundIndex && !levelDone ? styles.pipCurrent : ''}`}
              />
            ))}
          </span>
        </div>

        <div className={styles.scene}>
          {place.decor.map((item, index) => (
            <span key={`${place.id}-${index}`} className={styles.decorItem} data-spot={index} aria-hidden="true">
              {item}
            </span>
          ))}

          <div
            key={`bubble-${levelIndex}-${roundIndex}`}
            className={`${styles.bubble} ${answered ? styles.bubbleRight : ''}`}
            data-side={round.speaker}
          >
            <p className={`${styles.sentence} ${kind === 'build' ? styles.sentenceBuild : ''}`}>
              {kind === 'who' && fullSentence(round)}
              {kind === 'say' && (
                <>
                  <span className={`${styles.gap} ${styles.gapWide} ${answered ? styles.gapFilled : ''}`}>
                    {answered ? starterFor(round) : '?'}
                  </span>{' '}
                  {round.fact.word}.
                </>
              )}
              {kind === 'build' &&
                parts.map((part, index) => (
                  <span
                    key={index}
                    className={`${styles.gap} ${index === 2 ? styles.gapWide : ''} ${index < placed ? styles.gapFilled : ''} ${index === placed ? styles.gapNext : ''}`}
                  >
                    {index < placed ? part : '?'}
                  </span>
                ))}
            </p>
            <p className={styles.sentenceThai}>
              {answered ? (
                <span lang="th">{thaiSentence(round)}</span>
              ) : (
                <>
                  {round.fact.word} = <span lang="th">{thaiWord(round.fact)}</span>
                </>
              )}
            </p>
          </div>

          <div className={styles.people}>
            {SIDES.map((side) => {
              const person = people[side];
              const talking = side === round.speaker && !levelDone;
              const body = (
                <>
                  {badgeShown && side === round.owner && (
                    <span key={`badge-${roundIndex}`} className={styles.badge} data-side={side} role="img" aria-label={round.fact.word}>
                      {round.fact.emoji}
                    </span>
                  )}
                  <span className={styles.figure}>
                    <Person look={person} side={side} mouthClass={talking ? styles.talking : undefined} />
                  </span>
                  <span className={`${styles.nameTag} ${talking ? styles.nameTalking : ''}`}>
                    {talking ? '💬 ' : ''}
                    {person.name} <span lang="th">{person.nameTh}</span>
                  </span>
                </>
              );
              return kind === 'who' ? (
                <button
                  key={side}
                  type="button"
                  className={[
                    styles.person,
                    styles.personButton,
                    wrongChoice === `person-${side}` ? styles.wiggle : '',
                    hint && side === round.owner ? hintStyles.shine : '',
                    answered && side === round.owner ? styles.personRight : '',
                  ].join(' ')}
                  disabled={answered || levelDone}
                  onClick={() => tapPerson(side)}
                >
                  {body}
                </button>
              ) : (
                <div key={side} className={styles.person}>
                  {body}
                </div>
              );
            })}
          </div>
        </div>

        <p className={`${styles.status} ${statusTone}`} aria-live="polite">
          {status.en}
          <span lang="th">{status.th}</span>
        </p>

        {levelDone ? (
          lessonComplete ? (
            <Link
              ref={(node) => {
                nextRef.current = node;
              }}
              href="/zones/the-golden-baht-casino"
              className={styles.nextButton}
            >
              All done! · กลับไปหน้าบทเรียน
            </Link>
          ) : (
            <div className={styles.doneRow}>
              <button className={styles.againButton} type="button" onClick={() => startLevel(levelIndex)}>
                ↻ Again · อีกครั้ง
              </button>
              <button
                ref={(node) => {
                  nextRef.current = node;
                }}
                className={styles.nextButton}
                type="button"
                onClick={nextLevel}
              >
                Next level · ด่านต่อไป →
              </button>
            </div>
          )
        ) : (
          <>
            {kind === 'say' && (
              <div className={styles.starters} role="group" aria-label="Choose the words">
                {STARTERS.map((starter) => (
                  <button
                    key={starter}
                    type="button"
                    className={[
                      styles.choice,
                      wrongChoice === starter ? styles.wiggle : '',
                      hint && starter === starterFor(round) ? hintStyles.shine : '',
                    ].join(' ')}
                    disabled={answered}
                    onClick={() => tapStarter(starter)}
                  >
                    {starter}
                  </button>
                ))}
              </div>
            )}
            {kind === 'build' && (
              <div className={styles.tiles} role="group" aria-label="Words">
                {tiles.map((tile) => {
                  const used = parts.indexOf(tile) !== -1 && parts.indexOf(tile) < placed;
                  return (
                    <button
                      key={tile}
                      type="button"
                      className={[
                        styles.choice,
                        tile === round.fact.word ? styles.tileWord : '',
                        used ? styles.tileUsed : '',
                        wrongChoice === tile ? styles.wiggle : '',
                        hint && tile === parts[placed] ? hintStyles.shine : '',
                      ].join(' ')}
                      disabled={used || answered}
                      onClick={() => tapTile(tile)}
                    >
                      {tile}
                    </button>
                  );
                })}
                {hearButton}
              </div>
            )}
            {kind !== 'build' && hearButton}
          </>
        )}
      </section>
    </main>
  );
}

export default function BeachTalk() {
  return (
    <>
      <BeachTalkContent />
      <GameStatsFooter game="casino" totalLessons={CASINO_LESSON_COUNT} />
    </>
  );
}
