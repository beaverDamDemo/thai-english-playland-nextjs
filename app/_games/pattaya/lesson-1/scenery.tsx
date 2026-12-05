// Artwork for the naval battle: Pattaya bay on a sunny day.
// The background and the player's bow are static and built once; waves, clouds,
// gulls and ship wakes move with CSS only, so the game loop never redraws them.

import { memo, type CSSProperties } from 'react';
import styles from './NavalBattle.module.css';

export const HORIZON_PCT = 30; // where the sea meets the sky (% of arena height)

/** Ship size on a lane: further lanes (higher up) are smaller. `y` = waterline, % of height. */
export function laneScale(y: number): number {
  return 0.72 + ((y - 44) / 39) * 0.43;
}

// ── Background ──

function Cloud({ className }: { className: string }) {
  return (
    <svg className={`${styles.cloud} ${className}`} viewBox="0 0 160 52">
      <ellipse cx="80" cy="34" rx="70" ry="16" fill="#fff" opacity="0.95" />
      <ellipse cx="56" cy="26" rx="30" ry="20" fill="#fff" />
      <ellipse cx="96" cy="20" rx="34" ry="20" fill="#fff" />
      <ellipse cx="80" cy="42" rx="66" ry="9" fill="#dfe9f2" />
    </svg>
  );
}

function Gull({ className }: { className: string }) {
  return (
    <svg className={`${styles.gull} ${className}`} viewBox="0 0 24 8">
      <path d="M1 6 Q6 0 12 5 Q18 0 23 6" stroke="#3a4550" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

// Rows of wave crests, closer together near the horizon (perspective).
const WAVE_ROWS = [33, 36.5, 41, 46.5, 53, 60.5, 69, 78.5, 89];

export const SEA_SCENERY = (
  <div className={styles.scenery} aria-hidden="true">
    <div className={styles.sky} style={{ bottom: `${100 - HORIZON_PCT}%` }} />
    <div className={styles.sun} />
    <Cloud className={styles.cloudA} />
    <Cloud className={styles.cloudB} />
    <Cloud className={styles.cloudC} />
    <Gull className={styles.gullA} />
    <Gull className={styles.gullB} />

    {/* Islands on the horizon, like Koh Larn and Koh Sak off Pattaya */}
    <svg
      className={styles.islands}
      style={{ bottom: `${100 - HORIZON_PCT}%` }}
      viewBox="0 0 1000 60"
      preserveAspectRatio="none"
    >
      <path d="M0 60 L0 46 C 50 40 90 26 160 24 C 230 22 270 40 330 50 L 350 60Z" fill="#8fb0c3" />
      <path d="M430 60 C 460 52 490 47 520 48 C 550 49 575 55 595 60Z" fill="#a2bfcf" />
      <path d="M650 60 C 690 38 740 14 810 12 C 870 11 910 30 950 42 C 975 49 990 52 1000 53 L1000 60Z" fill="#7fa4b9" />
    </svg>

    <div className={styles.sea} style={{ top: `${HORIZON_PCT}%` }} />
    {/* Sunlight glittering on the water below the sun */}
    <div className={styles.sunGlitter} style={{ top: `${HORIZON_PCT}%` }} />
    {WAVE_ROWS.map((top, i) => {
      const depth = (top - HORIZON_PCT) / (100 - HORIZON_PCT); // 0 far … 1 near
      return (
        <div
          key={top}
          className={styles.waveRow}
          style={{
            top: `${top}%`,
            height: `${2 + depth * 10}px`,
            backgroundSize: `${40 + depth * 120}px 100%`,
            opacity: 0.35 + depth * 0.35,
            animationDuration: `${14 - depth * 7}s`,
            animationDirection: i % 2 ? 'reverse' : 'normal',
          }}
        />
      );
    })}
  </div>
);

// ── Enemy ships: four made-up kinds, all facing right ──
// Every picture uses viewBox 0 0 120 50 with the waterline at y = 45, so they
// line up the same way on their lane. Each question uses all four kinds.

export type ShipKind = 0 | 1 | 2 | 3;
export const SHIP_KINDS: ShipKind[] = [0, 1, 2, 3];

const CONTAINER_COLORS = ['#d9483b', '#f2b705', '#1f9e89', '#ef7b2d', '#3b78c2', '#7d5ba6'];
const RIBBON_COLORS = ['#e8453c', '#f2b705', '#16a3a8', '#d6457f', '#7d5ba6'];

/** Smoke puffs rising from a funnel top at (x, y). */
function Smoke({ x, y }: { x: number; y: number }) {
  return (
    <g>
      {[0, 0.8, 1.6].map((delay) => (
        <circle
          key={delay}
          className={styles.smoke}
          cx={x}
          cy={y}
          r="2.6"
          fill="#e9edf0"
          style={{ animationDelay: `${delay}s` }}
        />
      ))}
    </g>
  );
}

/** White wake trailing behind the stern, from (x, 45) backwards. */
function Wake({ x }: { x: number }) {
  return (
    <g className={styles.wake}>
      <path d={`M${x} 43.8 L${x - 52} 45.4 L${x} 47 Z`} fill="#ffffff" opacity="0.55" />
      <ellipse cx={x + 2} cy="45.4" rx="9" ry="2.2" fill="#ffffff" opacity="0.8" />
    </g>
  );
}

function PatrolBoat({ flag }: { flag: string }) {
  return (
    <>
      <defs>
        <linearGradient id="patrolHull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#b8c3cd" />
          <stop offset="100%" stopColor="#74818e" />
        </linearGradient>
      </defs>
      <Smoke x={34} y={15} />
      <g className={styles.bob}>
        <path d="M3 31 L119 28 L107 45 L9 45 Z" fill="url(#patrolHull)" stroke="#4b5560" strokeWidth="1" />
        <path d="M9 45 L107 45 L109.2 42 L7.3 42 Z" fill="#b5473a" />
        <path d="M3 31 L119 28" stroke="#eef3f6" strokeWidth="1.3" />
        {[20, 34, 48, 62, 76, 90].map((x) => (
          <circle key={x} cx={x} cy="35.5" r="1.2" fill="#3f4852" />
        ))}
        <rect x="38" y="17" width="44" height="13" rx="1.5" fill="#dde3e8" stroke="#6b7580" strokeWidth="0.8" />
        <rect x="49" y="9" width="26" height="9" rx="1.5" fill="#eef2f5" stroke="#6b7580" strokeWidth="0.8" />
        <rect x="51" y="11.5" width="22" height="3.2" rx="0.8" fill="#2f4a63" />
        {[41, 48, 55, 62, 69, 76].map((x) => (
          <rect key={x} x={x} y="21" width="4" height="3" rx="0.6" fill="#2f4a63" />
        ))}
        <rect x="30" y="15" width="8" height="15" rx="1" fill="#59636d" />
        <rect x="30" y="18.5" width="8" height="3" fill={flag} />
        <line x1="62" y1="9" x2="62" y2="0.5" stroke="#3f4852" strokeWidth="1" />
        <rect x="57.5" y="3" width="9" height="1.6" rx="0.8" fill="#3f4852" />
        <path d="M62 0.5 L71 2.6 L62 4.7 Z" fill={flag} />
        <rect x="90" y="23.5" width="11" height="6" rx="2.5" fill="#6b7580" />
        <rect x="99" y="25" width="12" height="2" rx="1" fill="#4b5560" />
      </g>
    </>
  );
}

function CargoShip({ flag }: { flag: string }) {
  return (
    <>
      <Smoke x={14} y={5} />
      <g className={styles.bob}>
        <path d="M2 30 L112 30 L119 24 L108 45 L10 45 Z" fill="#2c4c78" stroke="#1b2f4b" strokeWidth="1" />
        <path d="M10 45 L108 45 L110.6 41.5 L8 41.5 Z" fill="#c2412f" />
        <path d="M2 30 H112 L119 24" stroke="#e9eef3" strokeWidth="1.2" fill="none" />
        {/* containers, two layers */}
        {[32, 44, 56, 68, 80, 92].map((x, i) => (
          <rect key={`a${x}`} x={x} y="23" width="11" height="7" rx="0.6" fill={CONTAINER_COLORS[i % 6]} stroke="#1b2f4b" strokeWidth="0.5" />
        ))}
        {[44, 56, 68, 80].map((x, i) => (
          <rect key={`b${x}`} x={x} y="16" width="11" height="7" rx="0.6" fill={CONTAINER_COLORS[(i + 3) % 6]} stroke="#1b2f4b" strokeWidth="0.5" />
        ))}
        {/* bridge at the stern */}
        <rect x="6" y="12" width="22" height="18" rx="1.5" fill="#f2f4f6" stroke="#8a96a2" strokeWidth="0.8" />
        <rect x="8" y="15" width="18" height="3" rx="0.6" fill="#2f4a63" />
        <rect x="8" y="21" width="18" height="2.4" rx="0.6" fill="#2f4a63" opacity="0.8" />
        <rect x="10" y="5" width="8" height="8" rx="1" fill="#f2f4f6" stroke="#8a96a2" strokeWidth="0.6" />
        <rect x="10" y="7" width="8" height="2.5" fill={flag} />
        {/* bow mast and flag */}
        <line x1="110" y1="26" x2="110" y2="12" stroke="#1b2f4b" strokeWidth="0.9" />
        <path d="M110 12 L118 14 L110 16 Z" fill={flag} />
      </g>
    </>
  );
}

function Tugboat({ flag }: { flag: string }) {
  return (
    <>
      <Smoke x={30.5} y={9} />
      <g className={styles.bob}>
        <path d="M14 30 L104 30 Q114 30 114 36 L106 45 L20 45 L14 38 Z" fill="#e0553a" stroke="#8f2f1f" strokeWidth="1" />
        <path d="M20 45 L106 45 L108.5 42 L17.5 42 Z" fill="#2b2b2b" />
        <path d="M14 30 L104 30 Q114 30 114 36" stroke="#ffd2c4" strokeWidth="1.2" fill="none" />
        {[26, 40, 54, 68, 82, 96].map((x) => (
          <circle key={x} cx={x} cy="36" r="3" fill="#2a2a2a" stroke="#555" strokeWidth="0.8" />
        ))}
        <path d="M112 32 Q117 36 112 41" stroke="#2a2a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
        <rect x="40" y="15" width="38" height="15" rx="3" fill="#fdfdfb" stroke="#9aa3ab" strokeWidth="0.8" />
        {[48, 58, 68].map((x) => (
          <circle key={x} cx={x} cy="22" r="2.6" fill="#2f4a63" stroke="#9aa3ab" strokeWidth="0.6" />
        ))}
        <rect x="47" y="8" width="25" height="8" rx="2" fill="#fdfdfb" stroke="#9aa3ab" strokeWidth="0.8" />
        <rect x="49" y="10" width="21" height="3" rx="0.8" fill="#2f4a63" />
        <rect x="26" y="9" width="9" height="21" rx="1.5" fill="#f2c230" stroke="#a7811c" strokeWidth="0.6" />
        <rect x="26" y="9" width="9" height="3" rx="1" fill="#2b2b2b" />
        <line x1="60" y1="8" x2="60" y2="1" stroke="#3f4852" strokeWidth="1" />
        <path d="M60 1 L68 3 L60 5 Z" fill={flag} />
      </g>
    </>
  );
}

function LongtailBoat({ flag }: { flag: string }) {
  return (
    <>
      {/* propeller spray at the end of the long tail */}
      <ellipse className={styles.prop} cx="-24" cy="45.5" rx="6" ry="2.4" fill="#ffffff" />
      <g className={styles.bob}>
        {/* the long-tail engine and shaft */}
        <line x1="8" y1="33" x2="-24" y2="45" stroke="#3d3d3d" strokeWidth="1.8" strokeLinecap="round" />
        <rect x="2" y="27" width="11" height="8" rx="2" fill="#5a5a5a" stroke="#333" strokeWidth="0.6" />
        {/* wooden hull with an upturned bow */}
        <path d="M6 35 L100 36 Q112 33 118 16 Q118 30 110 41 L100 45 L16 45 Q8 42 6 35 Z" fill="#9a6235" stroke="#5e3a1c" strokeWidth="1" />
        <path d="M9 39.5 L104 40.5" stroke="#7a4a24" strokeWidth="0.8" />
        <path d="M8 36.6 L101 37.6" stroke={flag} strokeWidth="1.8" />
        {/* ribbons tied to the bow, as on Thai longtail boats */}
        {RIBBON_COLORS.map((c, i) => (
          <path
            key={c}
            d={`M${117 - i * 0.6} ${17 + i * 0.8} q${-2 + i} 5 ${-1 + i * 0.5} ${9 + i}`}
            stroke={c}
            strokeWidth="1.3"
            fill="none"
            strokeLinecap="round"
          />
        ))}
        {/* canopy roof in the fleet colour */}
        <line x1="40" y1="24" x2="40" y2="36.5" stroke="#5e3a1c" strokeWidth="1" />
        <line x1="80" y1="24" x2="80" y2="37" stroke="#5e3a1c" strokeWidth="1" />
        <path d="M33 25 Q60 17 87 25 L87 27.5 Q60 19.5 33 27.5 Z" fill={flag} stroke="#00000033" strokeWidth="0.6" />
        {/* two passengers */}
        <circle cx="52" cy="31" r="2.4" fill="#5b3a29" />
        <rect x="49.8" y="32.6" width="4.4" height="4" rx="1.5" fill="#f2f2f2" />
        <circle cx="66" cy="31" r="2.4" fill="#3b2a1e" />
        <rect x="63.8" y="32.6" width="4.4" height="4" rx="1.5" fill="#f2b705" />
      </g>
    </>
  );
}

const WAKE_START: Record<ShipKind, number> = { 0: 8, 1: 9, 2: 19, 3: -24 };

function ShipArtInner({
  kind,
  flagColor,
  facing,
  bobDelay,
}: {
  kind: ShipKind;
  flagColor: string;
  facing: 1 | -1;
  bobDelay: number;
}) {
  return (
    <svg
      className={styles.shipArt}
      viewBox="0 0 120 50"
      xmlns="http://www.w3.org/2000/svg"
      style={{ transform: facing === -1 ? 'scaleX(-1)' : undefined, '--bob-delay': `${bobDelay}s` } as CSSProperties}
    >
      {/* soft shadow on the water */}
      <ellipse cx="60" cy="46" rx="56" ry="2.6" fill="#0b2a44" opacity="0.25" />
      <Wake x={WAKE_START[kind]} />
      {kind === 0 && <PatrolBoat flag={flagColor} />}
      {kind === 1 && <CargoShip flag={flagColor} />}
      {kind === 2 && <Tugboat flag={flagColor} />}
      {kind === 3 && <LongtailBoat flag={flagColor} />}
      <path className={styles.bowWave} d="M104 45 Q113 40 121 44 Q114 47 104 46Z" fill="#ffffff" />
    </svg>
  );
}

/** Ship picture; memoised so moving the ship (60 times a second) doesn't redraw it. */
export const ShipArt = memo(ShipArtInner);

// ── The player's ship: the bow, seen from behind, in the foreground ──

export const PLAYER_BOW = (
  <svg className={styles.playerBow} viewBox="0 0 220 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="bowDeck" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#a9b4bf" />
        <stop offset="100%" stopColor="#6f7b87" />
      </linearGradient>
    </defs>
    {/* spray at the tip */}
    <path className={styles.bowSpray} d="M96 12 Q110 -2 124 12 Q110 8 96 12Z" fill="#ffffff" opacity="0.85" />
    {/* hull sides and deck */}
    <path d="M18 90 L110 8 L202 90 Z" fill="#5d6873" />
    <path d="M36 90 L110 16 L184 90 Z" fill="url(#bowDeck)" />
    <path d="M18 90 L110 8 L202 90" fill="none" stroke="#e8eef3" strokeWidth="2.5" />
    {/* deck planks */}
    {[0.25, 0.45, 0.65, 0.85].map((t) => (
      <line key={t} x1={110 - 74 * t} y1={16 + 74 * t} x2={110 + 74 * t} y2={16 + 74 * t} stroke="#5f6a75" strokeWidth="0.8" opacity="0.6" />
    ))}
    {/* torpedo launcher */}
    <ellipse cx="110" cy="66" rx="22" ry="11" fill="#4b5560" stroke="#2f363d" strokeWidth="1.2" />
    <rect x="104" y="30" width="5" height="34" rx="2.5" fill="#39414a" />
    <rect x="111" y="30" width="5" height="34" rx="2.5" fill="#39414a" />
    <ellipse cx="110" cy="64" rx="13" ry="6" fill="#5f6a75" />
    {/* anchor chain */}
    <path d="M70 70 Q80 64 90 70" stroke="#3a3f44" strokeWidth="2" strokeDasharray="2 1.5" fill="none" />
    <path d="M150 70 Q140 64 130 70" stroke="#3a3f44" strokeWidth="2" strokeDasharray="2 1.5" fill="none" />
  </svg>
);
