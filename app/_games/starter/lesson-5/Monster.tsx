'use client';

import { useEffect, useRef } from 'react';
import { LOOKS, type MonsterConfig, type MonsterLook, type PartId } from './body';
import styles from './Monster.module.css';
import hintStyles from '@/app/_games/starter/_components/hint.module.css';

/** Something the monster does. A new `id` plays it again, even if `kind` is the same. */
export type MonsterAction = { kind: PartId | 'wrong' | 'dance'; id: number };

const LINE = '#3f4448';

const EYE_X: Record<number, number[]> = {
  0: [],
  1: [100],
  2: [78, 122],
  3: [62, 100, 138],
};

const LEG_X: Record<number, number[]> = {
  0: [],
  1: [100],
  2: [80, 120],
  3: [66, 100, 134],
  4: [60, 86, 114, 140],
};

const ARM_SLOTS = [
  { x1: 52, y1: 140, x2: 20, y2: 150 },
  { x1: 148, y1: 140, x2: 180, y2: 150 },
  { x1: 50, y1: 168, x2: 18, y2: 188 },
  { x1: 150, y1: 168, x2: 182, y2: 188 },
];

type Frames = Keyframe[];

const BLINK_POP: Frames = [
  { transform: 'scale(1, 1)' },
  { transform: 'scale(1, 0.1)', offset: 0.25 },
  { transform: 'scale(1.25, 1.25)', offset: 0.6 },
  { transform: 'scale(1, 1)' },
];
const EAR_WIGGLE: Frames = [
  { transform: 'rotate(0deg)' },
  { transform: 'rotate(-20deg)' },
  { transform: 'rotate(16deg)' },
  { transform: 'rotate(-10deg)' },
  { transform: 'rotate(0deg)' },
];
const NOSE_SNEEZE: Frames = [
  { transform: 'scale(1)' },
  { transform: 'scale(1.35)', offset: 0.45 },
  { transform: 'scale(0.85)', offset: 0.6 },
  { transform: 'scale(1)' },
];
const BODY_SNEEZE: Frames = [
  { transform: 'none' },
  { transform: 'translateY(3px) scale(1.03, 0.96)', offset: 0.45 },
  { transform: 'translateY(-6px) rotate(-5deg)', offset: 0.62 },
  { transform: 'none' },
];
const MOUTH_CHOMP: Frames = [
  { transform: 'scale(1, 1)' },
  { transform: 'scale(1.1, 1.9)' },
  { transform: 'scale(1, 0.8)' },
  { transform: 'scale(1.1, 1.9)' },
  { transform: 'scale(1, 1)' },
];
const BODY_JUMP: Frames = [
  { transform: 'none' },
  { transform: 'translateY(4px) scale(1.08, 0.9)', offset: 0.15 },
  { transform: 'translateY(-32px) scale(0.95, 1.06)', offset: 0.5 },
  { transform: 'translateY(3px) scale(1.06, 0.94)', offset: 0.85 },
  { transform: 'none' },
];
const BODY_SHAKE: Frames = [
  { transform: 'none' },
  { transform: 'translateX(-8px) rotate(-4deg)' },
  { transform: 'translateX(8px) rotate(4deg)' },
  { transform: 'translateX(-6px) rotate(-3deg)' },
  { transform: 'translateX(5px) rotate(2deg)' },
  { transform: 'none' },
];
const BODY_DANCE: Frames = [
  { transform: 'none' },
  { transform: 'translateY(-10px) rotate(-9deg)' },
  { transform: 'translateY(0) rotate(0deg)' },
  { transform: 'translateY(-10px) rotate(9deg)' },
  { transform: 'translateY(0) rotate(0deg)' },
  { transform: 'translateY(-14px) rotate(-6deg)' },
  { transform: 'translateY(0) rotate(0deg)' },
  { transform: 'translateY(-14px) rotate(6deg)' },
  { transform: 'none' },
];

function play(svg: SVGSVGElement, kind: MonsterAction['kind']): void {
  const all = (selector: string) =>
    Array.from(svg.querySelectorAll<SVGGElement>(selector));
  const run = (selector: string, frames: Frames, duration: number) => {
    for (const element of all(selector)) {
      element.animate(frames, { duration, easing: 'ease-in-out' });
    }
  };
  const waveArms = (duration: number) => {
    for (const arm of all('[data-part="arm"] [data-act]')) {
      const angle = Number(arm.dataset.wave);
      arm.animate(
        [
          { transform: 'rotate(0deg)' },
          { transform: `rotate(${angle}deg)` },
          { transform: 'rotate(0deg)' },
          { transform: `rotate(${angle}deg)` },
          { transform: 'rotate(0deg)' },
        ],
        { duration, easing: 'ease-in-out' },
      );
    }
  };

  if (kind === 'eye') run('[data-part="eye"] [data-act]', BLINK_POP, 650);
  if (kind === 'ear') run('[data-part="ear"] [data-act]', EAR_WIGGLE, 750);
  if (kind === 'nose') {
    run('[data-part="nose"] [data-act]', NOSE_SNEEZE, 700);
    run('[data-root]', BODY_SNEEZE, 700);
  }
  if (kind === 'mouth') run('[data-part="mouth"] [data-act]', MOUTH_CHOMP, 750);
  if (kind === 'arm') waveArms(900);
  if (kind === 'leg') run('[data-root]', BODY_JUMP, 800);
  if (kind === 'wrong') run('[data-root]', BODY_SHAKE, 600);
  if (kind === 'dance') {
    run('[data-root]', BODY_DANCE, 1700);
    run('[data-part="eye"] [data-act]', BLINK_POP, 650);
    waveArms(1700);
  }
}

export default function Monster({
  config,
  look = LOOKS[0],
  action = null,
  onPartClick,
  hintPart,
  className,
}: {
  config: MonsterConfig;
  look?: MonsterLook;
  action?: MonsterAction | null;
  onPartClick?: (part: PartId) => void;
  /** This part glows (the Starter hint after two wrong taps). */
  hintPart?: PartId;
  className?: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const interactive = Boolean(onPartClick);

  useEffect(() => {
    const svg = svgRef.current;
    if (!svg || !action) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    play(svg, action.kind);
  }, [action]);

  // Each part pops in when it appears; the inner [data-act] group is what moves.
  function part(
    id: PartId,
    key: string,
    children: React.ReactNode,
    actProps: React.SVGProps<SVGGElement> & { 'data-wave'?: number } = {},
  ) {
    const inner = (
      <g data-act="" className={styles.act} {...actProps}>
        {children}
      </g>
    );
    if (!interactive) {
      return (
        <g key={key} data-part={id} className={styles.pop}>
          {inner}
        </g>
      );
    }
    return (
      <g
        key={key}
        data-part={id}
        className={`${styles.pop} ${styles.touchable} ${id === hintPart ? hintStyles.shineSvg : ''}`}
        role="button"
        tabIndex={0}
        aria-label={id}
        onClick={() => onPartClick?.(id)}
        onKeyDown={(event) => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            onPartClick?.(id);
          }
        }}
      >
        {inner}
      </g>
    );
  }

  const arms = ARM_SLOTS.slice(0, config.arms);

  return (
    <svg
      ref={svgRef}
      className={`${styles.svg} ${className ?? ''}`}
      viewBox="0 0 200 240"
      aria-hidden={interactive ? undefined : true}
      role={interactive ? 'group' : undefined}
      aria-label={interactive ? 'Monster' : undefined}
    >
      <ellipse cx={100} cy={234} rx={62} ry={6} fill="rgba(40, 50, 60, 0.15)" />
      <g data-root="" className={styles.root}>
        <g className={styles.breathe}>
          {LEG_X[config.legs].map((x) =>
            part(
              'leg',
              `leg-${x}`,
              <>
                <rect x={x - 9} y={188} width={18} height={38} rx={8} fill={look.skin} stroke={LINE} strokeWidth={3} />
                <ellipse cx={x} cy={228} rx={14} ry={7} fill={look.shade} stroke={LINE} strokeWidth={3} />
              </>,
            ),
          )}
          {arms.map((arm) =>
            part(
              'arm',
              `arm-${arm.x1}-${arm.y1}`,
              <>
                {/* Wide invisible line so thin arms are easy to tap. */}
                <line x1={arm.x1} y1={arm.y1} x2={arm.x2} y2={arm.y2} stroke="transparent" strokeWidth={30} strokeLinecap="round" />
                <line x1={arm.x1} y1={arm.y1} x2={arm.x2} y2={arm.y2} stroke={LINE} strokeWidth={16} strokeLinecap="round" />
                <line x1={arm.x1} y1={arm.y1} x2={arm.x2} y2={arm.y2} stroke={look.skin} strokeWidth={10} strokeLinecap="round" />
                <circle cx={arm.x2} cy={arm.y2} r={8} fill={look.shade} stroke={LINE} strokeWidth={3} />
              </>,
              {
                className: `${styles.act} ${styles.armAct}`,
                style: { transformOrigin: `${arm.x1}px ${arm.y1}px` },
                // Left arms wave up by turning clockwise, right arms the other way.
                'data-wave': arm.x2 < arm.x1 ? 38 : -38,
              },
            ),
          )}
          {[45, 155].slice(0, config.ears).map((x) =>
            part(
              'ear',
              `ear-${x}`,
              <>
                <circle cx={x} cy={62} r={16} fill={look.skin} stroke={LINE} strokeWidth={3} />
                <circle cx={x} cy={62} r={7} fill={look.shade} />
              </>,
              { className: `${styles.act} ${styles.earAct}` },
            ),
          )}
          <ellipse cx={100} cy={128} rx={58} ry={66} fill={look.skin} stroke={LINE} strokeWidth={3} />
          <ellipse cx={100} cy={158} rx={32} ry={26} fill="rgba(255, 255, 255, 0.28)" />
          <circle cx={66} cy={136} r={7} fill={look.shade} opacity={0.45} />
          <circle cx={134} cy={136} r={7} fill={look.shade} opacity={0.45} />
          {EYE_X[config.eyes].map((x) =>
            part(
              'eye',
              `eye-${x}`,
              <g className={styles.blink}>
                <circle cx={x} cy={92} r={13} fill="#fff" stroke={LINE} strokeWidth={3} />
                <circle cx={x} cy={94} r={5} fill={LINE} />
                <circle cx={x + 2} cy={92} r={1.6} fill="#fff" />
              </g>,
            ),
          )}
          {config.nose &&
            part(
              'nose',
              'nose',
              <path d="M100 108 L90 130 H110 Z" fill={look.shade} stroke={LINE} strokeWidth={3} strokeLinejoin="round" />,
            )}
          {part(
            'mouth',
            'mouth',
            <path
              d="M76 150 Q100 176 124 150 Q100 158 76 150 Z"
              fill="#c2453f"
              stroke={LINE}
              strokeWidth={3}
              strokeLinejoin="round"
            />,
          )}
        </g>
      </g>
    </svg>
  );
}
