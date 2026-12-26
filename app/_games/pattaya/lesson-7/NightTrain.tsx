'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import LevelGame, {
  HearButton,
  InfoRow,
  StatusLine,
  shuffle,
  useAnswers,
  useLater,
  type LevelProps,
  type Theme,
} from '../_components/LevelGame';
import styles from './NightTrain.module.css';
import { LEVELS, makeGame, type Entry, type Ticket, type Train } from './calendar';

type TrainTheme = Theme & {
  /** The land outside: hills or sea behind the track, and the ground. */
  land: [string, string];
  /** Engine and its stripe. */
  engine: [string, string];
  /** Things along the track. */
  sights: string[];
};

const THEMES: TrainTheme[] = [
  { en: 'Night Express', th: 'รถไฟกลางคืน', icon: '🌙', sky: ['#111a45', '#46549b'], accent: '#4d57b8', dark: '#232a68', rim: '#ffc94a', land: ['#27356f', '#1a2450'], engine: ['#c9403b', '#ffd65c'], sights: ['⭐', '🌙', '⭐', '🏨'] },
  { en: 'Beach Line', th: 'รถไฟริมหาด', icon: '🏖️', sky: ['#69c9ee', '#e0f7ff'], accent: '#13809c', dark: '#0b4b5e', rim: '#f3a637', land: ['#2bafc9', '#f3d998'], engine: ['#1f8f8a', '#fff1c4'], sights: ['☁️', '🌴', '⛵', '🌴'] },
  { en: 'Jungle Train', th: 'รถไฟในป่า', icon: '🐘', sky: ['#8fd694', '#e9f8d8'], accent: '#2d8049', dark: '#194d2c', rim: '#e8a02c', land: ['#4a9f58', '#8a6a3f'], engine: ['#6b4a2c', '#f0c55a'], sights: ['🌳', '🐘', '🌿', '🐒'] },
  { en: 'Sunset Train', th: 'รถไฟยามเย็น', icon: '🌅', sky: ['#f2735a', '#ffdca2'], accent: '#b2463f', dark: '#6b2436', rim: '#ffb53b', land: ['#c2597a', '#7d3a58'], engine: ['#5a3a86', '#ffb9a0'], sights: ['☁️', '🌇', '🦩', '🌴'] },
  { en: 'Candy Train', th: 'รถไฟลูกกวาด', icon: '🍭', sky: ['#f7a8d0', '#fff0f8'], accent: '#b23a86', dark: '#6d1f54', rim: '#ff9d4d', land: ['#ffd0e6', '#c98adf'], engine: ['#ef5a9b', '#fff'], sights: ['🍭', '🍬', '🧁', '🍩'] },
];

const NEUTRAL = '#dfe7ee';
const PASSENGERS = ['👩', '👨', '👵', '👴', '👧', '👦', '🧑‍🌾', '👮', '🧑‍🍳', '🐒', '🐶', '🐱'];
/** The engine toots and the train drives round once. */
const DEPART_MS = 2100;
const NEXT_TICKET_MS = 1700;

function Scene({ theme, departing, children }: { theme: TrainTheme; departing: boolean; children: ReactNode }) {
  return (
    <div
      className={styles.scene}
      style={{ '--land': theme.land[0], '--ground': theme.land[1], '--engine': theme.engine[0], '--stripe': theme.engine[1] } as CSSProperties}
    >
      {theme.sights.map((sight, index) => (
        <span key={index} className={styles.sight} data-spot={index} aria-hidden="true">{sight}</span>
      ))}
      <div className={`${styles.train} ${departing ? styles.departing : ''}`}>
        <svg className={styles.engine} viewBox="0 0 56 56" aria-hidden="true">
          <circle className={departing ? styles.smoke : undefined} cx="16" cy="6" r="5" fill="#fff" opacity="0.85" />
          <path d="M11 12h10l-2 10h-6z" fill="var(--stripe)" />
          <path d="M4 22h30v22H4z" fill="var(--engine)" />
          <path d="M32 10h22v34H32z" fill="var(--engine)" />
          <path d="M37 15h12v11H37z" fill="#cdeeff" />
          <path d="M4 32h50v4H4z" fill="var(--stripe)" />
          <path d="M4 44 0 50h12z" fill="#39424c" />
          <g fill="#2b3138" stroke="var(--stripe)" strokeWidth="2">
            <circle cx="17" cy="46" r="7" />
            <circle cx="42" cy="46" r="7" />
          </g>
        </svg>
        {children}
      </div>
      <span className={styles.track} aria-hidden="true" />
    </div>
  );
}

function Order({ trains, theme, done, onDone }: LevelProps<TrainTheme> & { trains: Train[] }) {
  const answers = useAnswers();
  const later = useLater();
  const [trainIndex, setTrainIndex] = useState(0);
  const [coupled, setCoupled] = useState(1);
  const [departing, setDeparting] = useState(false);
  const { entries, yard } = trains[trainIndex];
  const last = entries[coupled - 1];
  const next: Entry | undefined = entries[coupled];
  const days = last.color !== undefined;
  // The Thai day colours help at first; then the learner needs the words.
  const colorHelp = coupled <= 3;

  function tap(entry: Entry): void {
    if (!next) return;
    if (entry !== next) {
      answers.wrong(entry.en, { en: `Not ${entry.en}. What comes after ${last.en}?`, th: `ยังไม่ใช่ หลัง${last.th}คืออะไร` });
      return;
    }
    answers.right({ en: `${entry.en}!`, th: entry.th });
    setCoupled(coupled + 1);
    if (coupled + 1 < entries.length) return;
    later(() => setDeparting(true), 500);
    later(() => {
      if (trainIndex === trains.length - 1) {
        onDone(answers.score.current.firstTry, answers.score.current.total);
        return;
      }
      setDeparting(false);
      setTrainIndex(trainIndex + 1);
      setCoupled(1);
      answers.clearMessage();
    }, 500 + DEPART_MS);
  }

  return (
    <>
      <InfoRow theme={theme} done={trainIndex + (next ? 0 : 1)} total={trains.length} />
      <Scene theme={theme} departing={departing}>
        {entries.slice(0, coupled).map((entry) => (
          <span key={entry.en} className={styles.car} style={{ '--car': entry.color ?? theme.engine[0] } as CSSProperties}>
            <span className={styles.window} aria-hidden="true">{entry.emoji ?? '✨'}</span>
            <span className={styles.short}>{entry.en.slice(0, 3)}</span>
          </span>
        ))}
        {next && <span className={`${styles.car} ${styles.gap}`}>?</span>}
      </Scene>
      {!done && (
        <>
          <StatusLine
            answers={answers}
            prompt={{ en: `${last.en} is first. What comes next?`, th: `${last.th}มาก่อน ต่อไปคือ${days ? 'วัน' : 'เดือน'}อะไร` }}
          />
          <div className={styles.yard} role="group" aria-label="Carriages">
            {yard.map((entry) => {
              const gone = entries.indexOf(entry) < coupled;
              return (
                <button
                  key={entry.en}
                  type="button"
                  className={`${styles.carriage} ${gone ? styles.gone : ''} ${answers.mood(entry.en, entry === next)}`}
                  style={{ '--car': days ? (colorHelp ? entry.color : NEUTRAL) : undefined } as CSSProperties}
                  disabled={gone}
                  onClick={() => tap(entry)}
                >
                  {entry.emoji && <span aria-hidden="true">{entry.emoji}</span>}
                  {entry.en}
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

function Tickets({ tickets, theme, done, onDone }: LevelProps<TrainTheme> & { tickets: Ticket[] }) {
  const answers = useAnswers();
  const later = useLater();
  const [passengers] = useState(() => shuffle(PASSENGERS).slice(0, tickets.length));
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [departing, setDeparting] = useState(false);
  const ticket = tickets[index];
  const boarded = index + (solved ? 1 : 0);
  const gapAt = ticket.en.indexOf('___');
  const full = gapAt === -1 ? `${ticket.en} = ${ticket.answer}` : ticket.en.replace('___', ticket.answer);

  function tap(option: string): void {
    if (solved) return;
    if (option !== ticket.answer) {
      answers.wrong(option, { en: `Not “${option}”. ${ticket.why.en}`, th: ticket.why.th });
      return;
    }
    answers.right({ en: 'All aboard!', th: 'ขึ้นรถไฟได้เลย!' });
    setSolved(true);
    if (index < tickets.length - 1) {
      later(() => {
        setIndex(index + 1);
        setSolved(false);
        answers.clearMessage();
      }, NEXT_TICKET_MS);
      return;
    }
    later(() => setDeparting(true), 700);
    later(() => onDone(answers.score.current.firstTry, answers.score.current.total), 700 + DEPART_MS);
  }

  return (
    <>
      <InfoRow theme={theme} done={boarded} total={tickets.length} />
      <Scene theme={theme} departing={departing}>
        {passengers.map((passenger, seat) => (
          <span key={passenger} className={styles.car} style={{ '--car': theme.engine[0] } as CSSProperties}>
            <span className={`${styles.window} ${seat < boarded ? styles.seated : ''}`} aria-hidden="true">{seat < boarded ? passenger : ''}</span>
          </span>
        ))}
      </Scene>
      {!done && (
        <>
          <div className={styles.ticket}>
            <span className={styles.passenger} aria-hidden="true">{passengers[index]}</span>
            <p className={styles.ticketText}>
              {solved ? full : gapAt === -1 ? ticket.en : (
                <>
                  {ticket.en.slice(0, gapAt)}
                  <span className={styles.blank}>?</span>
                  {ticket.en.slice(gapAt + 3)}
                </>
              )}
              <span lang="th">{ticket.th}</span>
            </p>
            {solved && <HearButton text={full} />}
          </div>
          <StatusLine answers={answers} prompt={{ en: 'Read the ticket. Tap the right carriage.', th: 'อ่านตั๋ว แล้วแตะตู้รถไฟให้ถูก' }} />
          <div className={styles.yard} role="group" aria-label="Carriages">
            {ticket.options.map((option) => (
              <button
                key={option}
                type="button"
                className={`${styles.carriage} ${answers.mood(option, option === ticket.answer)}`}
                disabled={solved}
                onClick={() => tap(option)}
              >
                {option}
              </button>
            ))}
          </div>
        </>
      )}
    </>
  );
}

function TrainLevel(props: LevelProps<TrainTheme>) {
  const [game] = useState(() => makeGame(props.level));
  return game.kind === 'order' ? <Order {...props} trains={game.trains} /> : <Tickets {...props} tickets={game.tickets} />;
}

export default function NightTrain() {
  return (
    <LevelGame
      lessonId="days-months"
      title="Night Train"
      levels={LEVELS}
      themes={THEMES}
      finale={{ en: 'What a trip!', th: 'เที่ยวสนุกมาก!' }}
      drops={['🚂', '🎫', '⭐', '🌙', '🧳']}
      render={(props) => <TrainLevel {...props} />}
    />
  );
}
