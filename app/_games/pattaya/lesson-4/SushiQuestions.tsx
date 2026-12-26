'use client';

import { useState, type CSSProperties } from 'react';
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
import styles from './SushiQuestions.module.css';
import { LEVELS, RULES, makeOrders, verbRule } from './orders';

type BarTheme = Theme & {
  /** Wall behind the customer, and the belt. */
  wall: string;
  belt: string;
  /** On the plates, and hanging above the bar. */
  food: string[];
  lamp: string;
};

const THEMES: BarTheme[] = [
  { en: 'Sushi Bar', th: 'ร้านซูชิ', icon: '🍣', sky: ['#f2b5a4', '#fff3ea'], accent: '#b23a30', dark: '#6b1d1a', rim: '#e8a63a', wall: '#f8dfc3', belt: '#4a4f58', food: ['🍣', '🍤', '🍙'], lamp: '🏮' },
  { en: 'Night Market', th: 'ตลาดกลางคืน', icon: '🌙', sky: ['#1d1b4b', '#5b4a9e'], accent: '#6a4fc0', dark: '#2d2166', rim: '#ffc24a', wall: '#37307a', belt: '#1c1a3c', food: ['🍢', '🍜', '🥟'], lamp: '💡' },
  { en: 'Ice Cream Bar', th: 'ร้านไอศกรีม', icon: '🍦', sky: ['#9fe0ea', '#fff0f7'], accent: '#c2447f', dark: '#74204c', rim: '#53bcd0', wall: '#ffe3ef', belt: '#8a6bb0', food: ['🍦', '🍨', '🍧'], lamp: '🎀' },
  { en: 'Fruit Bar', th: 'ร้านผลไม้', icon: '🥭', sky: ['#a5db7d', '#fdfbd8'], accent: '#3d7d2c', dark: '#234c18', rim: '#f59b2c', wall: '#e9f6c8', belt: '#7a5534', food: ['🥭', '🍉', '🍍'], lamp: '🌿' },
  { en: 'Under the Sea', th: 'ใต้ทะเล', icon: '🐙', sky: ['#1c86b8', '#b5eef0'], accent: '#0f6f96', dark: '#0a405c', rim: '#ff9c7a', wall: '#7fd3e2', belt: '#145270', food: ['🦐', '🦀', '🐟'], lamp: '🫧' },
];

const CUSTOMERS = ['👩', '👨', '👵', '👴', '👮', '🧑‍🍳', '🧕', '👷', '🐱', '🐵', '🐼', '🦊'];
const NEXT_MS = 1900;
const PROMPTS = [
  { en: 'Start with Do or Does.', th: 'สร้างคำถาม เริ่มด้วย Do หรือ Does' },
  { en: 'Good! Now: who?', th: 'ดีมาก! ต่อไป: ใคร' },
  { en: 'Good! Now: the action.', th: 'ดีมาก! ต่อไป: ทำอะไร' },
];
const PROMPT_DID = { en: 'Start with Do, Does or Did.', th: 'สร้างคำถาม เริ่มด้วย Do, Does หรือ Did' };

function SushiLevel({ level, theme, done, onDone }: LevelProps<BarTheme>) {
  const answers = useAnswers();
  const later = useLater();
  const [orders] = useState(() => makeOrders(level));
  const [customers] = useState(() => shuffle(CUSTOMERS).slice(0, orders.length));
  const [index, setIndex] = useState(0);
  const [filled, setFilled] = useState(0);
  const order = orders[index];
  const solved = filled === order.parts.length;
  const question = `${order.parts.join(' ')} ${order.rest}`;

  function tap(plate: string): void {
    if (solved) return;
    if (plate !== order.parts[filled]) {
      const helper = ['Do', 'Does', 'Did'].includes(plate);
      const rule =
        filled === 0
          ? helper ? RULES[order.parts[0]] : { en: 'First comes Do, Does or Did.', th: 'คำแรกคือ Do, Does หรือ Did' }
          : filled === 1
            ? { en: 'Who? Read the Thai line.', th: 'ใคร? อ่านบรรทัดภาษาไทย' }
            : verbRule(order.parts);
      answers.wrong(plate, { en: `Not “${plate}”. ${rule.en}`, th: rule.th });
      return;
    }
    setFilled(filled + 1);
    if (filled + 1 < order.parts.length) {
      answers.step();
      return;
    }
    answers.right({ en: 'Yummy! A perfect question.', th: 'อร่อย! คำถามถูกต้อง' });
    later(() => {
      if (index === orders.length - 1) {
        onDone(answers.score.current.firstTry, answers.score.current.total);
        return;
      }
      setIndex(index + 1);
      setFilled(0);
      answers.clearMessage();
    }, NEXT_MS);
  }

  return (
    <>
      <InfoRow theme={theme} done={index + (solved ? 1 : 0)} total={orders.length} />
      <div className={styles.bar} style={{ '--wall': theme.wall, '--belt': theme.belt } as CSSProperties}>
        <span className={styles.lamps} aria-hidden="true">
          <span>{theme.lamp}</span>
          <span>{theme.lamp}</span>
          <span>{theme.lamp}</span>
        </span>
        <div className={styles.customerRow}>
          <span key={index} className={`${styles.customer} ${solved ? styles.happy : ''}`} aria-hidden="true">{customers[index]}</span>
          <p className={styles.bubble}>{order.reply}</p>
          <span className={styles.topic} aria-hidden="true">{order.emoji}</span>
        </div>
        <div className={styles.ticket}>
          <p className={styles.question}>
            {order.parts.map((part, slot) => (
              <span
                key={slot}
                className={`${styles.slot} ${slot < filled ? styles.slotFull : slot === filled ? styles.slotNow : ''}`}
              >
                {slot < filled ? part : '?'}
              </span>
            ))}{' '}
            {order.rest}
            <span lang="th">{order.th}</span>
          </p>
          {solved && <HearButton text={question} />}
        </div>
      </div>

      {!done && (
        <>
          <StatusLine answers={answers} prompt={filled === 0 && level > 0 ? PROMPT_DID : PROMPTS[Math.min(filled, 2)]} />
          <div
            className={`${styles.belt} ${solved ? '' : styles.moving}`}
            role="group"
            aria-label="Plates"
            style={{ '--belt': theme.belt } as CSSProperties}
          >
            {order.plates.map((plate, spot) => {
              const used = order.parts.slice(0, filled).includes(plate);
              return (
                <button
                  key={`${index}-${plate}`}
                  type="button"
                  className={`${styles.plate} ${used ? styles.used : ''} ${answers.mood(plate, plate === order.parts[filled])}`}
                  disabled={used || solved}
                  onClick={() => tap(plate)}
                >
                  <span aria-hidden="true">{theme.food[spot % theme.food.length]}</span>
                  {plate}
                </button>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}

export default function SushiQuestions() {
  return (
    <LevelGame
      lessonId="questions"
      title="Sushi Questions"
      levels={LEVELS}
      themes={THEMES}
      finale={{ en: 'Delicious!', th: 'อร่อยมาก!' }}
      drops={['🍣', '🍤', '🍙', '🥢', '⭐']}
      render={(props) => <SushiLevel {...props} />}
    />
  );
}
