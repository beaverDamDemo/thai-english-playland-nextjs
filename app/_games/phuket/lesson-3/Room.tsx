import type { ReactNode } from 'react';
import { OBJECTS, type ObjectId, type Prep } from './places';
import styles from './CheekyMonkey.module.css';

// One room (or one corner of the town) with one object in it. Every room has its own walls,
// so "next to the bed" can never also be next to something else.
// Drawn on 200 x 170: tops are at y 78, the floor is at y 146, the name is written below.

const WOOD = '#a8693a';
const WOOD_DARK = '#7a4726';

const ART: Record<ObjectId, ReactNode> = {
  bed: (
    <>
      <path d="M18 146V48h10v98zM132 146V64h10v82z" fill={WOOD_DARK} />
      <rect x="26" y="78" width="108" height="12" rx="4" fill="#fff" />
      <path d="M56 78h78v12H56z" fill="#e8577a" />
      <rect x="30" y="70" width="24" height="10" rx="5" fill="#dff0ff" stroke="#9fc3dc" />
    </>
  ),
  table: (
    <>
      <path d="M28 86h9v60h-9zM123 86h9v60h-9z" fill={WOOD_DARK} />
      <rect x="18" y="78" width="124" height="10" rx="3" fill={WOOD} />
    </>
  ),
  chair: (
    <>
      <path d="M36 146V24h9v122zM116 88h9v58h-9z" fill={WOOD_DARK} />
      <path d="M36 28h9v44h-9z" fill="#2f9e8f" />
      <rect x="34" y="78" width="93" height="11" rx="4" fill="#2f9e8f" />
    </>
  ),
  cupboard: (
    <>
      <rect x="32" y="78" width="96" height="68" rx="3" fill={WOOD} />
      <rect x="40" y="86" width="80" height="54" fill="#4d2c17" />
      <path d="M32 82 16 90v60l16-6zM128 82l12 6v62l-12-6z" fill={WOOD_DARK} />
    </>
  ),
  box: (
    <>
      <rect x="32" y="78" width="96" height="68" rx="3" fill="#d9a05b" />
      <rect x="41" y="87" width="78" height="52" fill="#7c5227" />
      <path d="M32 78h96v6H32z" fill="#efc083" />
    </>
  ),
  fridge: (
    <>
      <rect x="36" y="78" width="88" height="68" rx="6" fill="#e9f3f7" stroke="#8fb0bd" strokeWidth="3" />
      <rect x="45" y="86" width="70" height="54" rx="3" fill="#9fdcf2" />
      <path d="M36 80 18 88v62l18-6z" fill="#c8dde5" stroke="#8fb0bd" strokeWidth="2" />
    </>
  ),
  car: (
    <>
      <path d="M36 112 46 82q2-4 7-4h56q5 0 8 4l12 30z" fill="#d8413a" />
      <path d="M48 112 56 86h48l12 26z" fill="#c9efff" />
      <rect x="14" y="110" width="128" height="26" rx="9" fill="#d8413a" />
      <circle cx="42" cy="136" r="12" fill="#222" />
      <circle cx="114" cy="136" r="12" fill="#222" />
      <circle cx="42" cy="136" r="5" fill="#ccc" />
      <circle cx="114" cy="136" r="5" fill="#ccc" />
    </>
  ),
  bench: (
    <>
      <path d="M28 86h9v60h-9zM123 86h9v60h-9z" fill="#4b5a62" />
      <rect x="16" y="78" width="128" height="10" rx="3" fill="#3b8f58" />
    </>
  ),
  tree: (
    <>
      <path d="M72 70h16l4 76H68z" fill={WOOD_DARK} />
      <circle cx="46" cy="54" r="30" fill="#2f9350" />
      <circle cx="114" cy="54" r="30" fill="#2f9350" />
      <circle cx="80" cy="40" r="36" fill="#3bab60" />
    </>
  ),
  school: <Building wall="#ffd98a" roof="#c8553d" sign="📚" />,
  home: <Building wall="#cfeec4" roof="#3f7f5a" sign="❤️" />,
  market: <Building wall="#ffe9c9" roof="#e2574c" sign="🥭" flat />,
  temple: <Building wall="#fff3cf" roof="#d99a1c" sign="🙏" tall />,
  bank: <Building wall="#d6e4f5" roof="#345f9b" sign="💰" flat />,
  'bus stop': (
    <>
      <path d="M38 60h7v86h-7zM155 60h7v86h-7z" fill="#53656e" />
      <rect x="28" y="46" width="144" height="14" rx="4" fill="#2874b8" />
      <rect x="48" y="62" width="104" height="60" fill="#d8effb" opacity="0.8" />
      <text x="100" y="40" textAnchor="middle" fontSize="28">🚌</text>
    </>
  ),
};

function Building({ wall, roof, sign, flat, tall }: { wall: string; roof: string; sign: string; flat?: boolean; tall?: boolean }) {
  const top = tall ? 6 : 20;
  return (
    <>
      <rect x="36" y="52" width="128" height="94" fill={wall} />
      <path d={flat ? 'M26 34h148v20H26z' : `M22 56 100 ${top} 178 56z`} fill={roof} />
      <rect x="72" y="86" width="56" height="60" rx="4" fill="#6b4a33" />
      <text x="100" y={flat ? 54 : 58} textAnchor="middle" fontSize="24">{sign}</text>
    </>
  );
}

/** Centre of each place, in the 200 x 170 drawing. */
const SPOTS: Record<Prep, { x: number; y: number }> = {
  on: { x: 80, y: 52 },
  in: { x: 80, y: 113 },
  under: { x: 80, y: 117 },
  'next to': { x: 168, y: 119 },
  at: { x: 100, y: 115 },
};

const INDOOR_WALLS = ['#ffe3cf', '#d8ecf7', '#e7e0f7', '#e2f2d6', '#fff0bf', '#fbdde6'];

type Props = {
  object: ObjectId;
  outdoor: boolean;
  wall: number;
  /** What is shown at a place of this room. */
  renderSpot: (prep: Prep) => ReactNode;
  preps: Prep[];
};

export default function Room({ object, outdoor, wall, preps, renderSpot }: Props) {
  return (
    <div className={styles.room}>
      <svg viewBox="0 0 200 170" aria-hidden="true">
        <rect width="200" height="170" fill={outdoor ? '#bfe8fb' : INDOOR_WALLS[wall % INDOOR_WALLS.length]} />
        <rect y="138" width="200" height="32" fill={outdoor ? '#8ccb7c' : '#d8aa77'} />
        {ART[object]}
      </svg>
      <span className={styles.roomName}>{OBJECTS[object].phrase.replace('the ', '')}</span>
      {preps.map((prep) => (
        <span
          key={prep}
          className={styles.spot}
          style={{ left: `${SPOTS[prep].x / 2}%`, top: `${(SPOTS[prep].y / 170) * 100}%` }}
        >
          {renderSpot(prep)}
        </span>
      ))}
    </div>
  );
}
