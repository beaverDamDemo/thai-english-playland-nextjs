// Artwork for the tank arena: a coastal firing range near Pattaya.
// The four scenes (beach, sunset, night, rain) recolour it in the stylesheet, by the
// arena's data-scene. Everything here is static and built once at module load, so the game's
// 60 fps loop never redraws it; clouds, waves and tank wheels move with CSS only.

import type { CSSProperties } from 'react';
import styles from './TankGame.module.css';
import { groundPct, HORIZON_PCT, sceneryWidthPct, SHORE_PCT } from './geometry';

// ── Small pieces ──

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

function Palm({ left, height, flip = false }: { left: number; height: number; flip?: boolean }) {
  return (
    <svg
      className={styles.palm}
      viewBox="0 0 60 100"
      style={{
        left: `${left}%`,
        bottom: `${100 - SHORE_PCT - 1.2}%`,
        height: `${height}%`,
        transform: flip ? 'scaleX(-1)' : undefined,
      }}
    >
      <path d="M30 100 C 31 70, 36 45, 34 23" stroke="#6d5a40" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <g fill="#3f7347">
        <path d="M34 22 C 20 14, 8 18, 2 30 C 12 22, 22 22, 34 24Z" />
        <path d="M34 22 C 48 12, 58 16, 60 28 C 50 21, 42 21, 34 24Z" />
        <path d="M34 22 C 28 6, 16 2, 8 6 C 18 8, 26 14, 33 23Z" />
        <path d="M34 22 C 42 6, 54 4, 58 10 C 50 10, 42 15, 35 23Z" />
        <path d="M34 22 C 34 10, 38 2, 44 0 C 40 8, 38 16, 35 23Z" />
      </g>
      <circle cx="33" cy="25" r="2" fill="#5a3d1e" />
      <circle cx="36.5" cy="25.5" r="2" fill="#5a3d1e" />
    </svg>
  );
}

/** Something standing on the field at `dist` metres, sized and placed by perspective. */
function fieldStyle(x: number, dist: number, scale: number): CSSProperties {
  return {
    left: `${x}%`,
    top: `${groundPct(dist)}%`,
    width: `${sceneryWidthPct(dist) * scale}%`,
  };
}

const BUSHES: Array<[x: number, dist: number, scale: number]> = [
  [4, 1500, 0.7], [17, 2600, 0.9], [33, 1200, 0.55], [47, 3200, 1], [58, 2000, 0.6],
  [69, 1000, 0.5], [83, 2900, 0.9], [92, 1300, 0.65], [27, 4000, 1.2], [76, 4200, 1.1],
];

const BUNKERS: Array<[x: number, dist: number]> = [
  [12, 3600], [62, 3000], [88, 2200],
];

function Bush({ x, dist, scale }: { x: number; dist: number; scale: number }) {
  return (
    <svg className={styles.fieldThing} viewBox="0 0 40 18" style={fieldStyle(x, dist, scale)}>
      <ellipse cx="12" cy="12" rx="11" ry="7" fill="#3b6a2b" />
      <ellipse cx="25" cy="9" rx="12" ry="9" fill="#467a32" />
      <ellipse cx="32" cy="13" rx="8" ry="5" fill="#35612a" />
      <ellipse cx="20" cy="17" rx="19" ry="1.6" fill="#000" opacity="0.2" />
    </svg>
  );
}

function Bunker({ x, dist }: { x: number; dist: number }) {
  return (
    <svg className={styles.fieldThing} viewBox="0 0 60 18" style={fieldStyle(x, dist, 1.1)}>
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={`b${i}`} x={2 + i * 11.5} y="9" width="11" height="8" rx="3.5" fill="#c9b07a" stroke="#8f7a4e" strokeWidth="0.8" />
      ))}
      {[0, 1, 2, 3].map((i) => (
        <rect key={`t${i}`} x={8 + i * 11.5} y="2" width="11" height="8" rx="3.5" fill="#d6be88" stroke="#8f7a4e" strokeWidth="0.8" />
      ))}
    </svg>
  );
}

// Perspective bands on the field (mown stripes), boundaries at these distances.
const FIELD_BANDS = [4400, 3200, 2400, 1800, 1400, 1100, 850, 650, 500, 380, 280];

// ── Background: sky, sun, sea, islands, shore, field ──

export const SCENERY = (
  <div className={styles.scenery} aria-hidden="true">
    <div className={styles.sky} style={{ bottom: `${100 - HORIZON_PCT}%` }} />
    <div className={styles.stars} />
    <div className={styles.sun} />
    <div className={styles.searchlights} style={{ bottom: `${100 - SHORE_PCT}%` }}>
      <i />
      <i />
    </div>
    <Cloud className={styles.cloudA} />
    <Cloud className={styles.cloudB} />
    <Cloud className={styles.cloudC} />

    {/* Islands on the horizon, like Koh Larn off Pattaya */}
    <svg
      className={styles.islands}
      style={{ bottom: `${100 - HORIZON_PCT}%` }}
      viewBox="0 0 1000 60"
      preserveAspectRatio="none"
    >
      <path d="M0 60 L0 50 C 40 48 80 34 130 33 C 180 32 210 46 250 52 L 270 60Z" fill="#93b3c6" />
      <path d="M300 60 C 330 53 360 49 390 50 C 420 51 440 56 460 60Z" fill="#a3c0cf" />
      <path d="M560 60 C 600 40 640 18 705 16 C 765 15 805 32 845 43 C 885 51 935 53 1000 54 L1000 60Z" fill="#80a5ba" />
    </svg>

    <div className={styles.sea} style={{ top: `${HORIZON_PCT}%`, bottom: `${100 - SHORE_PCT}%` }} />

    {/* Field, with mown stripes that narrow towards the horizon */}
    <div className={styles.land} style={{ top: `${SHORE_PCT}%` }} />
    <svg className={styles.fieldBands} viewBox="0 0 100 100" preserveAspectRatio="none">
      {FIELD_BANDS.slice(0, -1).map((far, i) => {
        const y1 = Math.max(SHORE_PCT, groundPct(far));
        const y2 = Math.min(100, groundPct(FIELD_BANDS[i + 1]));
        return i % 2 === 0 ? (
          <rect key={far} x="0" y={y1} width="100" height={y2 - y1} fill="#ffffff" opacity="0.05" />
        ) : null;
      })}
    </svg>

    {/* Shore: trees and palms along the beach */}
    <svg
      className={styles.treeLine}
      style={{ bottom: `${100 - SHORE_PCT - 0.6}%` }}
      viewBox="0 0 1000 40"
      preserveAspectRatio="none"
    >
      <path d="M0 40 L0 22 C 30 10 60 16 80 12 C 110 6 140 18 170 14 C 200 10 230 20 260 24 L 270 40Z" fill="#5d8752" />
      <path d="M560 40 C 590 22 620 14 660 16 C 700 18 720 8 760 12 C 800 16 820 24 850 30 L 860 40Z" fill="#5d8752" />
    </svg>
    <Palm left={5} height={13} />
    <Palm left={11} height={10} flip />
    <Palm left={20} height={12} />
    <Palm left={64} height={11} flip />
    <Palm left={72} height={14} />
    <Palm left={94} height={12} flip />

    {BUNKERS.map(([x, dist]) => (
      <Bunker key={`k${x}`} x={x} dist={dist} />
    ))}
    {BUSHES.map(([x, dist, scale]) => (
      <Bush key={`b${x}`} x={x} dist={dist} scale={scale} />
    ))}
  </div>
);

// ── Foreground: sandbags in the bottom corners (drawn over the tank) ──

function Sandbags({ side }: { side: 'left' | 'right' }) {
  const rows = [
    { y: 44, n: 6, dx: 0 },
    { y: 26, n: 5, dx: 17 },
    { y: 8, n: 3, dx: side === 'left' ? 34 : 66 },
  ];
  return (
    <svg className={`${styles.sandbags} ${side === 'left' ? styles.sandbagsLeft : styles.sandbagsRight}`} viewBox="0 0 220 70">
      {rows.map((row) =>
        Array.from({ length: row.n }, (_, i) => (
          <g key={`${row.y}-${i}`}>
            <rect x={row.dx + i * 34} y={row.y} width="36" height="22" rx="10" fill="#cdb57f" stroke="#7f6b43" strokeWidth="1.5" />
            <path d={`M${row.dx + i * 34 + 6} ${row.y + 7} q12 -4 24 0`} stroke="#e4d2a3" strokeWidth="2" fill="none" />
          </g>
        )),
      )}
    </svg>
  );
}

export const FOREGROUND = (
  <div className={styles.foreground} aria-hidden="true">
    <Sandbags side="left" />
    <Sandbags side="right" />
  </div>
);

export const RAIN = <div className={styles.rain} aria-hidden="true" />;

// ── The tank (a made-up design), facing right; the page flips it to drive left ──
// Geometry kept from the old picture: 160×80 box, tracks touch the ground at y = 76.

const WHEEL_X = [24, 46, 68, 90, 112, 134];

export const TANK_SVG = (
  <svg viewBox="0 0 160 80" xmlns="http://www.w3.org/2000/svg" className={styles.tankSvg}>
    <defs>
      <linearGradient id="tankHull" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--tank-light)" />
        <stop offset="55%" stopColor="var(--tank-mid)" />
        <stop offset="100%" stopColor="var(--tank-dark)" />
      </linearGradient>
      <linearGradient id="tankTurret" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="var(--tank-light)" />
        <stop offset="100%" stopColor="var(--tank-dark)" />
      </linearGradient>
    </defs>

    {/* ground shadow */}
    <ellipse cx="80" cy="76.5" rx="78" ry="3.2" fill="#000" opacity="0.35" />

    {/* tracks, with moving tread marks */}
    <rect x="6" y="56" width="148" height="20" rx="10" fill="#2a2925" stroke="#161512" strokeWidth="1.2" />
    <rect className={styles.treads} x="7.5" y="57.5" width="145" height="17" rx="8.5" fill="none" stroke="#56534a" strokeWidth="2" strokeDasharray="3 3" />

    {/* road wheels (spokes turn) and sprockets */}
    {WHEEL_X.map((x) => (
      <g key={x}>
        <circle cx={x} cy="66" r="7.2" fill="#55534a" stroke="#1c1b18" strokeWidth="1" />
        <g className={styles.wheel}>
          <line x1={x - 5} y1="66" x2={x + 5} y2="66" stroke="#2e2d28" strokeWidth="1.4" />
          <line x1={x} y1="61" x2={x} y2="71" stroke="#2e2d28" strokeWidth="1.4" />
        </g>
        <circle cx={x} cy="66" r="2.3" fill="#8a8678" />
      </g>
    ))}
    <circle cx="12" cy="63" r="4.5" fill="#46443c" stroke="#1c1b18" strokeWidth="1" />
    <circle cx="148" cy="63" r="4.5" fill="#46443c" stroke="#1c1b18" strokeWidth="1" />

    {/* side skirt and upper hull */}
    <path d="M8 50 H152 L157 56 L150 61 H12 L3 56 Z" fill="url(#tankHull)" stroke="var(--tank-line)" strokeWidth="1" />
    <path d="M10 50 L18 40 H136 L155 46 L152 50 Z" fill="url(#tankHull)" stroke="var(--tank-line)" strokeWidth="1" />
    <path d="M18 40 H136" stroke="var(--tank-shine)" strokeWidth="1" />
    {[20, 40, 60, 80, 100, 120, 140].map((x) => (
      <circle key={x} cx={x} cy="55.5" r="0.9" fill="var(--tank-line)" />
    ))}

    {/* turret, rear stowage box */}
    <rect x="40" y="29" width="14" height="10" rx="2" fill="var(--tank-dark)" stroke="var(--tank-line)" strokeWidth="0.8" />
    <path d="M50 40 L54 28 Q56 21 64 20.5 H102 Q112 20.5 118 28 L122 40 Z" fill="url(#tankTurret)" stroke="var(--tank-line)" strokeWidth="1.2" />
    <path d="M57 25 Q60 21.5 65 21.5 H101" stroke="var(--tank-shine)" strokeWidth="1" fill="none" />

    {/* camouflage */}
    <g fill="var(--tank-camo-a)" opacity="0.6">
      <path d="M24 46 q10 -6 22 0 q-6 5 -22 0z" />
      <path d="M96 47 q12 -5 26 1 q-10 5 -26 -1z" />
      <path d="M66 27 q10 -5 19 1 q-8 5 -19 -1z" />
    </g>
    <g fill="var(--tank-camo-b)" opacity="0.5">
      <path d="M44 55 q8 -3 17 1 q-7 3 -17 -1z" />
      <path d="M104 31 q7 -4 12 1 q-6 3 -12 -1z" />
      <path d="M128 55 q7 -3 14 1 q-6 3 -14 -1z" />
    </g>

    {/* gun */}
    <rect x="117" y="26" width="9" height="10" rx="2" fill="var(--tank-dark)" stroke="var(--tank-line)" strokeWidth="0.8" />
    <rect x="124" y="29.2" width="32" height="3.6" rx="1.4" fill="var(--tank-dark)" stroke="var(--tank-line)" strokeWidth="0.6" />
    <rect x="134" y="28.2" width="8" height="5.6" rx="2" fill="var(--tank-dark)" stroke="var(--tank-line)" strokeWidth="0.6" />
    <rect x="154" y="28.6" width="5" height="4.8" rx="1" fill="var(--tank-line)" />

    {/* hatch, sight, antenna, headlight */}
    <ellipse cx="74" cy="20.5" rx="9" ry="3" fill="var(--tank-mid)" stroke="var(--tank-line)" strokeWidth="0.8" />
    <rect x="90" y="16.5" width="7" height="4.5" rx="1" fill="#4b5560" stroke="#2c3238" strokeWidth="0.6" />
    <rect x="91.2" y="17.4" width="4.6" height="1.6" rx="0.5" fill="#9fd3ff" opacity="0.8" />
    <line x1="60" y1="22" x2="52" y2="2" stroke="#3b3326" strokeWidth="0.8" />
    <rect x="149" y="44" width="4" height="3" rx="1" fill="#fff4c2" stroke="var(--tank-line)" strokeWidth="0.5" />
  </svg>
);
