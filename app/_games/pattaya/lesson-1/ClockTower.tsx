'use client';

import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import LevelGame, {
  HearButton,
  InfoRow,
  StatusLine,
  useAnswers,
  useLater,
  type LevelProps,
  type Theme,
} from '../_components/LevelGame';
import styles from './ClockTower.module.css';
import { HALF_DAY, LEVELS, makeRounds, time24, timeDigits, timeWords } from './clock';

type TowerTheme = Theme & {
  wall: string;
  roof: string;
  face: string;
  /** Hour hand and minute hand. */
  hands: [string, string];
  /** On the roof, and beside the tower. */
  top: string;
  side: string;
};

const THEMES: TowerTheme[] = [
  { en: 'Old Town', th: 'เมืองเก่า', icon: '🏛️', sky: ['#7fcdf0', '#e8f8ff'], accent: '#1f7a9c', dark: '#134a61', rim: '#eda63a', wall: '#e7c391', roof: '#b5503c', face: '#fffdf4', hands: ['#c0392b', '#1d4f7a'], top: '🐦', side: '🌳' },
  { en: 'Golden Temple', th: 'วัดทอง', icon: '🛕', sky: ['#ffc86b', '#fff4d6'], accent: '#a8630c', dark: '#6b3906', rim: '#d23f2f', wall: '#f5d36b', roof: '#c33b2c', face: '#fffaf0', hands: ['#c33b2c', '#1c6b52'], top: '✨', side: '🐘' },
  { en: 'Sea Tower', th: 'หอคอยริมทะเล', icon: '🐠', sky: ['#4fc3c7', '#dffaf4'], accent: '#0f7f86', dark: '#0a4a55', rim: '#ff8f6b', wall: '#bfeae6', roof: '#ff7d62', face: '#f6fffe', hands: ['#e4573d', '#0a5a78'], top: '🐚', side: '🐠' },
  { en: 'Neon City', th: 'เมืองนีออน', icon: '🌃', sky: ['#2a1550', '#7a3b9a'], accent: '#8a3fc0', dark: '#3b1764', rim: '#4fe0e6', wall: '#4b2a80', roof: '#e0409a', face: '#fdf4ff', hands: ['#d4267f', '#2c3fb0'], top: '⭐', side: '🎡' },
  { en: 'Toy Town', th: 'เมืองของเล่น', icon: '🧸', sky: ['#ffb3c7', '#fff3e4'], accent: '#c2417a', dark: '#74204a', rim: '#4bb3e6', wall: '#9fd8f5', roof: '#f7b733', face: '#fffef8', hands: ['#e0452f', '#5a3fa8'], top: '🎈', side: '🧸' },
];

const NEXT_MS = 1900;
/** Centre and radius of the clock in the drawing. */
const CX = 160;
const CY = 136;
const R = 92;
const HOURS = Array.from({ length: 12 }, (_, index) => index + 1);

function skyFor(minutes: number): string {
  const hour = Math.floor(minutes / 60);
  if (hour < 5 || hour >= 20) return 'night';
  if (hour < 8) return 'morning';
  return hour < 17 ? 'day' : 'evening';
}

function Hand({ angle, length, width, color, ghost }: { angle: number; length: number; width: number; color: string; ghost?: boolean }) {
  return (
    <line
      className={ghost ? styles.ghost : styles.hand}
      x1={CX}
      y1={CY}
      x2={CX}
      y2={CY - length}
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${CX}px ${CY}px` }}
    />
  );
}

function ClockLevel({ level, theme, done, onDone }: LevelProps<TowerTheme>) {
  const answers = useAnswers();
  const later = useLater();
  const [rounds] = useState(() => makeRounds(level));
  const [index, setIndex] = useState(0);
  // Not wrapped at 12, so the hands never spin backwards.
  const [minutes, setMinutes] = useState(rounds[0].start);
  const [isPm, setIsPm] = useState(() => Math.random() < 0.5);
  const [solved, setSolved] = useState(false);
  const drag = useRef<'hour' | 'minute' | null>(null);
  const round = rounds[index];
  const withAmPm = level === 2;
  const target = round.target % HALF_DAY;
  const shown = ((minutes % HALF_DAY) + HALF_DAY) % HALF_DAY;
  const timeRight = shown === target;
  const pmRight = !withAmPm || isPm === round.target >= HALF_DAY;
  const sky = withAmPm ? skyFor(shown + (isPm ? HALF_DAY : 0)) : solved ? skyFor(round.target) : 'day';
  const sentence = `${round.before} ${round.time}.`;

  function turn(change: number): void {
    if (solved) return;
    setMinutes((value) => value + change);
    answers.clearMessage();
  }

  /** Near the middle turns the short hand, further out the long one. */
  function point(event: PointerEvent<SVGSVGElement>, start: boolean): void {
    if (solved || (!start && !drag.current)) return;
    const box = event.currentTarget.getBoundingClientRect();
    const scale = 320 / box.width;
    const x = (event.clientX - box.left) * scale - CX;
    const y = (event.clientY - box.top) * scale - CY;
    const distance = Math.hypot(x, y);
    if (start) {
      if (distance > R + 8 || distance < 8) return;
      drag.current = distance < R * 0.56 ? 'hour' : 'minute';
      event.currentTarget.setPointerCapture(event.pointerId);
      answers.clearMessage();
    }
    const angle = (Math.atan2(x, -y) * 180) / Math.PI;
    const hand = drag.current;
    setMinutes((value) => {
      const size = hand === 'hour' ? HALF_DAY : 60;
      const minute = ((value % 60) + 60) % 60;
      const wanted = hand === 'hour' ? Math.round(angle / 30 - minute / 60) * 60 + minute : Math.round(angle / 90) * 15;
      let change = (((wanted - value) % size) + size) % size;
      if (change > size / 2) change -= size;
      return value + change;
    });
  }

  function ring(): void {
    if (solved) return;
    if (!timeRight || !pmRight) {
      answers.wrong(
        'bell',
        timeRight
          ? { en: `The hands are right. ${round.rule.en}`, th: `เข็มถูกแล้ว ${round.rule.th}` }
          : { en: `Your clock says ${withAmPm ? '' : `${timeWords(shown)}, `}${timeDigits(shown)}. ${round.rule.en}`, th: round.rule.th },
      );
      return;
    }
    answers.right({ en: 'Ding dong! Right on time.', th: 'เหง่งหง่าง! ตรงเวลาพอดี' });
    setSolved(true);
    later(() => {
      if (index === rounds.length - 1) {
        onDone(answers.score.current.firstTry, answers.score.current.total);
        return;
      }
      setIndex(index + 1);
      setMinutes(rounds[index + 1].start);
      setSolved(false);
      answers.clearMessage();
    }, NEXT_MS);
  }

  const steps = [
    { label: '−1', unit: 'hour', change: -60 },
    { label: '+1', unit: 'hour', change: 60 },
    { label: '−15', unit: 'min', change: -15 },
    { label: '+15', unit: 'min', change: 15 },
  ];
  const step = ({ label, unit, change }: (typeof steps)[number]) => (
    <button key={label} type="button" className={styles.step} data-unit={unit} disabled={solved} onClick={() => turn(change)}>
      {label}
      <small>{unit}</small>
    </button>
  );

  return (
    <>
      <InfoRow theme={theme} done={index + (solved ? 1 : 0)} total={rounds.length} />
      <div className={styles.sign}>
        <span className={styles.signEmoji} aria-hidden="true">{round.emoji}</span>
        <p className={styles.signText}>
          {round.before} <strong>{round.time}</strong>.
          <span lang="th">{round.th} {solved ? `${time24(round.target)} น.` : 'กี่โมง?'}</span>
        </p>
        {solved && <HearButton text={sentence} />}
      </div>

      <div className={styles.scene} data-sky={sky}>
        <svg
          className={styles.tower}
          viewBox="0 0 320 236"
          role="img"
          aria-label={`Clock: ${timeWords(shown)}`}
          onPointerDown={(event) => point(event, true)}
          onPointerMove={(event) => point(event, false)}
          onPointerUp={() => { drag.current = null; }}
          onPointerCancel={() => { drag.current = null; }}
        >
          <path d="M0 214h320v22H0z" fill="#00000026" />
          <path d="M66 60h188v176H66z" fill={theme.wall} />
          <path d="M160 0 270 62H50z" fill={theme.roof} />
          <circle cx={CX} cy={CY} r={R + 6} fill={theme.roof} />
          <circle className={styles.face} cx={CX} cy={CY} r={R} fill={theme.face} />
          {HOURS.map((hour) => {
            const angle = (hour * Math.PI) / 6;
            return (
              <text key={hour} x={CX + Math.sin(angle) * 76} y={CY - Math.cos(angle) * 76} className={styles.number}>{hour}</text>
            );
          })}
          {answers.hint && !timeRight && (
            <>
              <Hand ghost angle={target * 6} length={64} width={9} color={theme.hands[1]} />
              <Hand ghost angle={target / 2} length={40} width={12} color={theme.hands[0]} />
            </>
          )}
          <Hand angle={minutes * 6} length={64} width={6} color={theme.hands[1]} />
          <Hand angle={minutes / 2} length={40} width={9} color={theme.hands[0]} />
          <circle cx={CX} cy={CY} r="7" fill="#26323c" />
        </svg>
        <span className={styles.top} aria-hidden="true">{sky === 'night' ? '🌙' : sky === 'day' ? '☀️' : '🌅'}</span>
        <span className={styles.roofTop} aria-hidden="true">{theme.top}</span>
        <span className={`${styles.event} ${solved ? styles.party : ''}`} aria-hidden="true">{solved ? round.emoji : theme.side}</span>
        {withAmPm && ['AM', 'PM'].map((half) => (
          <button
            key={half}
            type="button"
            className={`${styles.half} ${answers.hint && !pmRight && (half === 'PM') !== isPm ? answers.mood('half', true) : ''}`}
            data-half={half}
            aria-pressed={(half === 'PM') === isPm}
            disabled={solved}
            onClick={() => {
              setIsPm(half === 'PM');
              answers.clearMessage();
            }}
          >
            {half}
          </button>
        ))}
      </div>

      {!done && (
        <>
          <StatusLine
            answers={answers}
            prompt={{ en: 'Turn the hands. Then ring the bell.', th: 'หมุนเข็มนาฬิกา แล้วกดกระดิ่ง' }}
            hintLine={
              timeRight && pmRight
                ? { en: 'That’s it! Ring the bell.', th: 'ใช่แล้ว! กดกระดิ่งเลย' }
                : timeRight
                  ? { en: `Tap ${isPm ? 'AM' : 'PM'}. ${round.rule.en}`, th: round.rule.th }
                  : { en: 'Turn the hands to the pale hands.', th: 'หมุนเข็มไปที่เข็มสีจาง' }
            }
          />
          <div
            className={styles.controls}
            role="group"
            aria-label="Clock controls"
            style={{ '--short': theme.hands[0], '--long': theme.hands[1] } as CSSProperties}
          >
            {steps.slice(0, 2).map(step)}
            <button
              type="button"
              className={`${styles.bell} ${answers.mood('bell', timeRight && pmRight)}`}
              aria-label="Ring the bell · กดกระดิ่ง"
              disabled={solved}
              onClick={ring}
            >
              🔔
            </button>
            {steps.slice(2).map(step)}
          </div>
        </>
      )}
    </>
  );
}

export default function ClockTower() {
  return (
    <LevelGame
      lessonId="telling-time"
      title="Clock Tower"
      levels={LEVELS}
      themes={THEMES}
      finale={{ en: 'Right on time!', th: 'ตรงเวลาพอดี!' }}
      drops={['🕰️', '🔔', '⏰', '⭐', '🎉']}
      render={(props) => <ClockLevel {...props} />}
    />
  );
}
