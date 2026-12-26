'use client';

import { useState, type CSSProperties } from 'react';
import LevelGame, {
  HearButton,
  InfoRow,
  StatusLine,
  useAnswers,
  useLater,
  type LevelProps,
  type Theme,
} from '../_components/LevelGame';
import styles from './TukTukRide.module.css';
import { LEVELS, RULES, answerFor, isWill, makeTrip } from './situations';

type RoadTheme = Theme & {
  ground: string;
  road: string;
  line: string;
  /** Along the road: left, middle, right. */
  sights: [string, string, string];
  rain?: boolean;
};

const THEMES: RoadTheme[] = [
  { en: 'Beach Road', th: 'ถนนเลียบหาด', icon: '🏖️', sky: ['#5cc5ea', '#e2f8ff'], accent: '#14789a', dark: '#0b465c', rim: '#f5a53a', ground: '#f4dda0', road: '#6d7680', line: '#fff', sights: ['🌴', '⛱️', '🐚'] },
  { en: 'Neon Street', th: 'ถนนแสงสี', icon: '🌃', sky: ['#22104a', '#71389c'], accent: '#a32e98', dark: '#421560', rim: '#45dfe6', ground: '#3a1f6b', road: '#17112b', line: '#ff5fc4', sights: ['🎤', '🎡', '🍹'] },
  { en: 'Rainy Day', th: 'วันฝนตก', icon: '☔', sky: ['#6f8ba5', '#d7e5ee'], accent: '#3d678c', dark: '#21405c', rim: '#ffcf4a', ground: '#7fae86', road: '#48525c', line: '#e8f1f7', sights: ['🌳', '☔', '🐸'], rain: true },
  { en: 'Sunset Hill', th: 'เนินเขายามเย็น', icon: '🌅', sky: ['#f0705a', '#ffe0a8'], accent: '#b0443c', dark: '#642030', rim: '#ffb638', ground: '#d98a5e', road: '#7a4250', line: '#ffe6b8', sights: ['🌵', '🛕', '🐘'] },
  { en: 'Flower Road', th: 'ถนนดอกไม้', icon: '🌸', sky: ['#f9b9d3', '#f4ffe9'], accent: '#a83c74', dark: '#662046', rim: '#5fb85a', ground: '#a6d98a', road: '#8a7f92', line: '#fff', sights: ['🌸', '🌻', '🦋'] },
];

const RIDE_MS = 2300;
type Side = 'left' | 'right';

function RideLevel({ level, theme, done, onDone }: LevelProps<RoadTheme>) {
  const answers = useAnswers();
  const later = useLater();
  const [trip] = useState(() => makeTrip(level));
  const [willSide] = useState<Side>(() => (Math.random() < 0.5 ? 'left' : 'right'));
  const [index, setIndex] = useState(0);
  const [solved, setSolved] = useState(false);
  const [blocked, setBlocked] = useState<Side | null>(null);
  const situation = trip[index];
  const answer = answerFor(situation);
  const answerSide: Side = isWill(situation.kind) === (willSide === 'left') ? 'left' : 'right';
  const [before, afterGap] = situation.line.split('___');
  const rule = RULES[situation.kind];
  const labels = (side: Side) => (side === willSide ? 'will' : `${situation.be} going to`);

  function drive(side: Side): void {
    if (solved) return;
    if (side !== answerSide) {
      setBlocked(side);
      answers.wrong(side, { en: `Road closed! ${rule.en}`, th: `ถนนปิด! ${rule.th}` });
      return;
    }
    answers.right(rule);
    setBlocked(null);
    setSolved(true);
    later(() => {
      if (index === trip.length - 1) {
        onDone(answers.score.current.firstTry, answers.score.current.total);
        return;
      }
      setIndex(index + 1);
      setSolved(false);
      answers.clearMessage();
    }, RIDE_MS);
  }

  return (
    <>
      <InfoRow theme={theme} done={index + (solved ? 1 : 0)} total={trip.length} />
      {!done && <div className={styles.card}>
        <span className={styles.cardEmoji} aria-hidden="true">{situation.emoji}</span>
        <p className={styles.cardText}>
          {situation.clue}
          <br />
          {before}
          <strong className={solved ? styles.full : styles.gap}>{solved ? answer : '?'}</strong>
          {afterGap}
          <span lang="th">{situation.th}</span>
        </p>
        {solved && <HearButton text={`${situation.clue} ${before}${answer}${afterGap}`} />}
      </div>}

      <div
        className={styles.scene}
        role="group"
        aria-label="Roads"
        style={{ '--ground': theme.ground } as CSSProperties}
      >
        <svg className={styles.roads} viewBox="0 0 360 220" preserveAspectRatio="none" aria-hidden="true">
          <g fill="none" strokeLinecap="round">
            <path d="M180 240V160C180 110 85 120 85 40" stroke={theme.road} strokeWidth="50" />
            <path d="M180 240V160C180 110 275 120 275 40" stroke={theme.road} strokeWidth="50" />
            <path d="M180 240V160C180 110 85 120 85 40" stroke={theme.line} strokeWidth="3" strokeDasharray="12 12" />
            <path d="M180 240V160C180 110 275 120 275 40" stroke={theme.line} strokeWidth="3" strokeDasharray="12 12" />
          </g>
        </svg>
        {theme.rain && <span className={styles.rain} aria-hidden="true" />}
        {theme.sights.map((sight, spot) => (
          <span key={sight} className={styles.sight} data-spot={spot} aria-hidden="true">{sight}</span>
        ))}
        {(['left', 'right'] as Side[]).map((side) => (
          <button
            key={side}
            type="button"
            className={`${styles.road} ${answers.mood(side, side === answerSide)}`}
            data-side={side}
            disabled={solved || done}
            onClick={() => drive(side)}
          >
            {blocked === side && <span className={styles.closed} aria-hidden="true">🚧</span>}
            {labels(side)}
          </button>
        ))}
        <span key={index} className={styles.tuktuk} data-go={solved ? answerSide : undefined} aria-hidden="true">🛺</span>
        {solved && !done && (
          <p className={styles.after}>
            <span className={styles.afterEmoji} aria-hidden="true">{situation.after.emoji}</span>
            {situation.after.en}
            <span lang="th">{situation.after.th}</span>
          </p>
        )}
      </div>

      {!done && (
        <StatusLine
          answers={answers}
          prompt={
            level === 0
              ? { en: 'Just now = will. Plan = going to.', th: 'ตัดสินใจตอนนี้ = will · วางแผนแล้ว = going to' }
              : level === 1
                ? { en: 'Help, promise = will. Sign = going to.', th: 'เสนอช่วย / สัญญา = will · เห็นสัญญาณ = going to' }
                : { en: 'Which road? Tap will or going to.', th: 'ไปทางไหน? แตะ will หรือ going to' }
          }
        />
      )}
    </>
  );
}

export default function TukTukRide() {
  return (
    <LevelGame
      lessonId="future-forms"
      title="Tuk-Tuk Ride"
      levels={LEVELS}
      themes={THEMES}
      finale={{ en: 'What a ride!', th: 'นั่งสนุกมาก!' }}
      drops={['🛺', '🌴', '⭐', '🎉', '🚦']}
      render={(props) => <RideLevel {...props} />}
    />
  );
}
