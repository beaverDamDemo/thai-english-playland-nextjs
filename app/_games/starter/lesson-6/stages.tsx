import type { ReactElement } from 'react';
import type { NumberEntry } from './rounds';

export type { NumberEntry };

/**
 * How a finished object comes alive. Names are classes in MagnetBuilder.module.css.
 * `pieces` animates single pieces (by index), `extra` adds shapes such as smoke.
 */
export type Alive = {
  whole?: string;
  pieces?: Record<number, string>;
  extra?: ReactElement[];
};

/** One object a level can build: 10 magnet pieces, placed bottom to top. */
export type Build = {
  /** As said in a sentence ("Build the house"): lower case except names like Thai. */
  object: string;
  objectTh: string;
  pieces: ReactElement[][];
  alive: Alive;
};

/** A level: its numbers, and the objects it can build (one is picked at random). */
export type Stage = {
  title: string;
  titleTh: string;
  range: string;
  numbers: NumberEntry[];
  builds: Build[];
};

const rect = (x: number, y: number, w: number, h: number, fill: string) => (
  <rect x={x} y={y} width={w} height={h} rx={1.5} fill={fill} />
);
const poly = (points: string, fill: string) => (
  <polygon points={points} fill={fill} />
);
const circle = (cx: number, cy: number, r: number, fill: string) => (
  <circle cx={cx} cy={cy} r={r} fill={fill} />
);
const ellipse = (cx: number, cy: number, rx: number, ry: number, fill: string) => (
  <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill={fill} />
);

const SMALL: NumberEntry[] = [
  { value: 1, en: 'one', th: 'หนึ่ง' },
  { value: 2, en: 'two', th: 'สอง' },
  { value: 3, en: 'three', th: 'สาม' },
  { value: 4, en: 'four', th: 'สี่' },
  { value: 5, en: 'five', th: 'ห้า' },
  { value: 6, en: 'six', th: 'หก' },
  { value: 7, en: 'seven', th: 'เจ็ด' },
  { value: 8, en: 'eight', th: 'แปด' },
  { value: 9, en: 'nine', th: 'เก้า' },
  { value: 10, en: 'ten', th: 'สิบ' },
];

const TEENS: NumberEntry[] = [
  { value: 11, en: 'eleven', th: 'สิบเอ็ด' },
  { value: 12, en: 'twelve', th: 'สิบสอง' },
  { value: 13, en: 'thirteen', th: 'สิบสาม' },
  { value: 14, en: 'fourteen', th: 'สิบสี่' },
  { value: 15, en: 'fifteen', th: 'สิบห้า' },
  { value: 16, en: 'sixteen', th: 'สิบหก' },
  { value: 17, en: 'seventeen', th: 'สิบเจ็ด' },
  { value: 18, en: 'eighteen', th: 'สิบแปด' },
  { value: 19, en: 'nineteen', th: 'สิบเก้า' },
  { value: 20, en: 'twenty', th: 'ยี่สิบ' },
];

const BIG_STEPS: NumberEntry[] = [
  { value: 10, en: 'ten', th: 'สิบ' },
  { value: 20, en: 'twenty', th: 'ยี่สิบ' },
  { value: 30, en: 'thirty', th: 'สามสิบ' },
  { value: 40, en: 'forty', th: 'สี่สิบ' },
  { value: 50, en: 'fifty', th: 'ห้าสิบ' },
  { value: 100, en: 'one hundred', th: 'หนึ่งร้อย' },
  { value: 200, en: 'two hundred', th: 'สองร้อย' },
  { value: 500, en: 'five hundred', th: 'ห้าร้อย' },
  { value: 900, en: 'nine hundred', th: 'เก้าร้อย' },
  { value: 1000, en: 'one thousand', th: 'หนึ่งพัน' },
];

const COMPOUNDS: NumberEntry[] = [
  { value: 21, en: 'twenty-one', th: 'ยี่สิบเอ็ด' },
  { value: 35, en: 'thirty-five', th: 'สามสิบห้า' },
  { value: 48, en: 'forty-eight', th: 'สี่สิบแปด' },
  { value: 67, en: 'sixty-seven', th: 'หกสิบเจ็ด' },
  { value: 99, en: 'ninety-nine', th: 'เก้าสิบเก้า' },
  { value: 125, en: 'one hundred twenty-five', th: 'หนึ่งร้อยยี่สิบห้า' },
  { value: 340, en: 'three hundred forty', th: 'สามร้อยสี่สิบ' },
  { value: 572, en: 'five hundred seventy-two', th: 'ห้าร้อยเจ็ดสิบสอง' },
  { value: 806, en: 'eight hundred six', th: 'แปดร้อยหก' },
  { value: 999, en: 'nine hundred ninety-nine', th: 'เก้าร้อยเก้าสิบเก้า' },
];

// Each stage builds one object from 10 magnet pieces, placed bottom to top.
const HOUSE = [
  [rect(14, 88, 72, 8, '#8d99ae')],
  [rect(20, 66, 30, 22, '#f4a261')],
  [rect(50, 66, 30, 22, '#f4a261')],
  [rect(20, 46, 30, 20, '#f6b985')],
  [rect(50, 46, 30, 20, '#f6b985')],
  [rect(42, 68, 16, 20, '#7f4f24')],
  [rect(26, 52, 12, 12, '#a5d8ff'), rect(61, 52, 12, 12, '#a5d8ff')],
  [poly('10,46 50,16 50,46', '#e03131')],
  [poly('50,16 90,46 50,46', '#c92a2a')],
  [rect(68, 14, 9, 20, '#6c757d')],
];

const ROCKET = [
  [poly('26,92 38,64 38,92', '#e03131')],
  [poly('74,92 62,64 62,92', '#e03131')],
  [rect(38, 66, 24, 26, '#dee2e6')],
  [rect(38, 42, 24, 24, '#f8f9fa')],
  [poly('38,42 50,12 62,42', '#e03131')],
  [circle(50, 54, 7, '#4dabf7'), circle(50, 54, 3, '#d0ebff')],
  [rect(38, 68, 24, 5, '#e03131')],
  [rect(42, 92, 16, 6, '#868e96')],
  [poly('42,98 58,98 50,112', '#ff922b'), poly('46,98 54,98 50,106', '#ffd43b')],
  [circle(14, 24, 3, '#ffd43b'), circle(86, 36, 3, '#ffd43b'), circle(80, 12, 2, '#ffd43b')],
];

const ROBOT = [
  [rect(33, 88, 12, 20, '#495057')],
  [rect(55, 88, 12, 20, '#495057')],
  [rect(26, 54, 48, 34, '#4dabf7')],
  [rect(12, 56, 12, 28, '#74c0fc')],
  [rect(76, 56, 12, 28, '#74c0fc')],
  [rect(32, 24, 36, 28, '#adb5bd')],
  [circle(42, 36, 5, '#ffd43b'), circle(42, 36, 2, '#212529')],
  [circle(58, 36, 5, '#ffd43b'), circle(58, 36, 2, '#212529')],
  [rect(49, 8, 2.5, 16, '#6c757d'), circle(50, 8, 4.5, '#e03131')],
  [
    rect(37, 62, 26, 16, '#1864ab'),
    circle(43, 70, 2.5, '#69db7c'),
    circle(50, 70, 2.5, '#ffd43b'),
    circle(57, 70, 2.5, '#ff6b6b'),
  ],
];

const CASTLE = [
  [rect(14, 70, 72, 28, '#c9b8a0')],
  [rect(6, 46, 22, 52, '#b8a58b')],
  [rect(72, 46, 22, 52, '#b8a58b')],
  [rect(37, 36, 26, 62, '#bfae96')],
  [rect(42, 76, 16, 22, '#7f4f24'), circle(50, 76, 8, '#7f4f24')],
  [poly('4,46 17,24 30,46', '#e03131')],
  [poly('70,46 83,24 96,46', '#e03131')],
  [poly('35,36 50,16 65,36', '#1c7ed6')],
  [
    rect(13, 56, 8, 11, '#343a40'),
    rect(79, 56, 8, 11, '#343a40'),
    rect(46, 46, 8, 12, '#343a40'),
  ],
  [rect(49.5, 2, 2, 15, '#6c757d'), poly('51.5,2 64,6 51.5,10', '#ffd43b')],
];

const STILT_HOUSE = [
  [rect(20, 70, 5, 28, '#7f4f24'), rect(47.5, 70, 5, 28, '#7f4f24'), rect(75, 70, 5, 28, '#7f4f24')],
  [rect(14, 64, 72, 7, '#a0522d')],
  [rect(20, 42, 30, 22, '#d4a373')],
  [rect(50, 42, 30, 22, '#d4a373')],
  [rect(43, 46, 14, 18, '#7f4f24')],
  [rect(25, 48, 11, 10, '#a5d8ff'), rect(64, 48, 11, 10, '#a5d8ff')],
  [poly('8,42 50,8 50,42', '#bc4749')],
  [poly('50,8 92,42 50,42', '#9d2f33')],
  [poly('8,42 3,32 13,39', '#e9c46a'), poly('92,42 97,32 87,39', '#e9c46a'), poly('48,10 50,1 52,10', '#e9c46a')],
  [
    rect(86, 66, 2, 32, '#6f4518'),
    rect(94, 66, 2, 32, '#6f4518'),
    rect(86, 74, 10, 2, '#6f4518'),
    rect(86, 82, 10, 2, '#6f4518'),
    rect(86, 90, 10, 2, '#6f4518'),
  ],
];

const BARN = [
  [rect(8, 90, 84, 8, '#6a994e')],
  [rect(18, 58, 32, 32, '#c1121f')],
  [rect(50, 58, 32, 32, '#c1121f')],
  [rect(22, 42, 56, 16, '#d62828')],
  [rect(38, 66, 24, 24, '#fdf0d5'), rect(41, 69, 18, 18, '#780000')],
  [rect(44, 44, 12, 11, '#fdf0d5'), rect(46, 46, 8, 7, '#ffd166')],
  [poly('12,44 24,28 50,18 50,44', '#5c677d')],
  [poly('50,18 76,28 88,44 50,44', '#4a5568')],
  [rect(87, 52, 11, 38, '#adb5bd'), circle(92.5, 52, 5.5, '#868e96')],
  [rect(49, 6, 2, 13, '#6c757d'), poly('51,6 59,9 51,12', '#ffd43b')],
];

const AIRPLANE = [
  [rect(29, 86, 2, 6, '#495057'), rect(69, 86, 2, 6, '#495057'), circle(30, 95, 4, '#343a40'), circle(70, 95, 4, '#343a40')],
  [rect(18, 70, 34, 18, '#e9ecef')],
  [rect(52, 70, 30, 18, '#f8f9fa')],
  [poly('82,70 96,79 82,88', '#dee2e6')],
  [poly('18,70 8,46 28,70', '#e03131')],
  [rect(18, 82, 64, 3, '#e03131')],
  [circle(50, 76, 2.5, '#4dabf7'), circle(59, 76, 2.5, '#4dabf7'), circle(68, 76, 2.5, '#4dabf7')],
  [poly('62,79 46,79 30,96 42,96', '#1c7ed6')],
  [poly('83,72 91,77 83,78', '#1864ab')],
  [circle(18, 30, 5, '#ffffff'), circle(25, 27, 6.5, '#ffffff'), circle(32, 30, 5, '#ffffff'), circle(74, 18, 4, '#ffffff'), circle(80, 16, 5, '#ffffff')],
];

const BALLOON = [
  [rect(40, 90, 20, 14, '#a0522d')],
  [rect(38, 87, 24, 4, '#7f4f24')],
  [rect(42, 70, 1.5, 18, '#495057'), rect(56.5, 70, 1.5, 18, '#495057')],
  [poly('27,48 73,48 58,70 42,70', '#c92a2a')],
  [circle(50, 38, 26, '#e03131')],
  [ellipse(50, 38, 15, 26, '#ffd43b')],
  [ellipse(50, 38, 6, 26, '#4dabf7')],
  [rect(42, 67, 16, 4, '#ffd43b')],
  [circle(88, 14, 7, '#ffd43b')],
  [circle(10, 76, 5, '#ffffff'), circle(17, 73, 6, '#ffffff'), circle(24, 76, 5, '#ffffff')],
];

const wheel = (cx: number) => [
  circle(cx, 92, 9, '#212529'),
  rect(cx - 1, 85, 2, 14, '#adb5bd'),
  rect(cx - 7, 91, 14, 2, '#adb5bd'),
  circle(cx, 92, 3, '#dee2e6'),
];

const CAR = [
  [rect(2, 100, 96, 8, '#495057')],
  wheel(28),
  wheel(72),
  [rect(10, 70, 80, 18, '#f03e3e')],
  [poly('24,70 34,50 66,50 78,70', '#fa5252')],
  [poly('31,68 37,54 48,54 48,68', '#a5d8ff'), poly('52,68 52,54 63,54 71,68', '#a5d8ff')],
  [rect(84, 74, 6, 6, '#ffe066')],
  [rect(10, 74, 4, 6, '#ff8787')],
  [rect(10, 81, 80, 3, '#ffffff')],
  [rect(36, 44, 28, 6, '#7f4f24'), rect(40, 41, 8, 3, '#e9c46a'), rect(52, 41, 8, 3, '#74c0fc')],
];

const TRAIN = [
  [rect(2, 100, 96, 3, '#495057')],
  [circle(16, 94, 6, '#212529'), circle(32, 94, 6, '#212529'), circle(70, 94, 6, '#212529'), circle(86, 94, 6, '#212529')],
  [rect(6, 68, 34, 20, '#2b8a3e'), circle(6, 74, 3, '#ffe066')],
  [rect(38, 50, 20, 38, '#37b24d')],
  [rect(42, 56, 12, 10, '#a5d8ff')],
  [rect(12, 52, 8, 16, '#343a40')],
  [rect(57, 82, 8, 4, '#495057')],
  [rect(64, 60, 32, 28, '#1c7ed6')],
  [rect(68, 66, 10, 10, '#a5d8ff'), rect(82, 66, 10, 10, '#a5d8ff')],
  [rect(36, 46, 24, 5, '#c92a2a'), rect(62, 56, 36, 5, '#c92a2a')],
];

const TEMPLE = [
  [rect(8, 90, 84, 8, '#e9ecef')],
  [rect(14, 82, 72, 8, '#dee2e6')],
  [rect(22, 56, 56, 26, '#fff3bf')],
  [rect(24, 56, 4, 26, '#e9c46a'), rect(39, 56, 3, 26, '#e9c46a'), rect(58, 56, 3, 26, '#e9c46a'), rect(72, 56, 4, 26, '#e9c46a')],
  [rect(44, 64, 12, 18, '#c92a2a')],
  [poly('12,58 50,36 88,58', '#e03131')],
  [poly('12,58 50,36 88,58 83,58 50,40 17,58', '#ffd43b')],
  [poly('22,44 50,22 78,44', '#c92a2a')],
  [poly('22,44 50,22 78,44 73,44 50,26 27,44', '#ffd43b')],
  [poly('12,58 5,48 15,54', '#ffd43b'), poly('88,58 95,48 85,54', '#ffd43b'), poly('48,24 50,6 52,24', '#ffd43b')],
];

const LIGHTHOUSE = [
  [poly('4,104 18,92 38,96 60,90 80,94 96,104', '#868e96')],
  [poly('34,94 66,94 62,70 38,70', '#f8f9fa')],
  [poly('38,70 62,70 59,52 41,52', '#e03131')],
  [poly('41,52 59,52 57,38 43,38', '#f8f9fa')],
  [poly('43,38 57,38 56,31 44,31', '#e03131')],
  [rect(46, 80, 8, 14, '#7f4f24')],
  [rect(38, 28, 24, 4, '#343a40')],
  [rect(43, 16, 14, 12, '#ffe066')],
  [poly('40,16 50,6 60,16', '#c92a2a')],
  [rect(0, 104, 100, 10, '#339af0')],
];

const glowWindow = (key: string, x: number, y: number, w: number, h: number) => (
  <rect key={key} x={x} y={y} width={w} height={h} rx={1.5} fill="#ffe066" className="glow" />
);
const stars = [
  <circle key="f1" cx={20} cy={12} r={2.5} fill="#ff6b6b" className="twinkle" />,
  <circle key="f2" cx={84} cy={10} r={2.5} fill="#4dabf7" className="twinkle" style={{ animationDelay: '0.5s' }} />,
  <circle key="f3" cx={34} cy={6} r={2} fill="#ffd43b" className="twinkle" style={{ animationDelay: '1s' }} />,
];
const ALL = (from: number, to: number, name: string) =>
  Object.fromEntries(Array.from({ length: to - from + 1 }, (_, index) => [from + index, name]));

export const STAGES: Stage[] = [
  {
    title: 'Numbers 1 to 10',
    titleTh: 'เลข 1 ถึง 10',
    range: '1–10',
    numbers: SMALL,
    builds: [
      {
        object: 'house',
        objectTh: 'บ้าน',
        pieces: HOUSE,
        alive: {
          extra: [
            glowWindow('w1', 26, 52, 12, 12),
            glowWindow('w2', 61, 52, 12, 12),
            <circle key="s1" cx={72.5} cy={10} r={3.5} fill="#e9ecef" className="smoke" />,
            <circle key="s2" cx={72.5} cy={10} r={3.5} fill="#e9ecef" className="smoke" style={{ animationDelay: '0.8s' }} />,
            <circle key="s3" cx={72.5} cy={10} r={3.5} fill="#e9ecef" className="smoke" style={{ animationDelay: '1.6s' }} />,
          ],
        },
      },
      {
        object: 'Thai house',
        objectTh: 'บ้านไทย',
        pieces: STILT_HOUSE,
        alive: {
          pieces: { 8: 'antenna' },
          extra: [glowWindow('w1', 25, 48, 11, 10), glowWindow('w2', 64, 48, 11, 10), ...stars],
        },
      },
      {
        object: 'barn',
        objectTh: 'โรงนา',
        pieces: BARN,
        alive: {
          pieces: { 9: 'flag' },
          extra: [
            <g key="hen" className="peck">
              <circle cx={28} cy={86} r={3.5} fill="#ffffff" />
              <circle cx={24.5} cy={83} r={2} fill="#ffffff" />
              <polygon points="22.5,83 20,84 22.5,85" fill="#ff922b" />
              <circle cx={24.5} cy={80.8} r={1} fill="#e03131" />
            </g>,
            <g key="chick" className="peck" style={{ animationDelay: '0.6s' }}>
              <circle cx={36} cy={87.5} r={2} fill="#ffd43b" />
              <polygon points="33.8,87 32.5,87.8 33.8,88.4" fill="#ff922b" />
            </g>,
          ],
        },
      },
    ],
  },
  {
    title: 'Numbers 11 to 20',
    titleTh: 'เลข 11 ถึง 20',
    range: '11–20',
    numbers: TEENS,
    builds: [
      {
        object: 'rocket',
        objectTh: 'จรวด',
        pieces: ROCKET,
        alive: {
          pieces: { ...ALL(0, 8, 'launch'), 9: 'twinkle' },
          extra: [
            <g key="trail" className="launch">
              <polygon points="40,98 60,98 50,122" fill="#ff922b" className="flame" />
            </g>,
          ],
        },
      },
      {
        object: 'airplane',
        objectTh: 'เครื่องบิน',
        pieces: AIRPLANE,
        alive: {
          pieces: { ...ALL(0, 8, 'planeFly'), 9: 'cloudDrift' },
        },
      },
      {
        object: 'balloon',
        objectTh: 'บอลลูน',
        pieces: BALLOON,
        alive: {
          pieces: { ...ALL(0, 7, 'floatUp'), 9: 'cloudDrift' },
          extra: [
            <g key="burner" className="floatUp">
              <polygon points="46,87 54,87 50,78" fill="#ff922b" className="flame" />
            </g>,
          ],
        },
      },
    ],
  },
  {
    title: 'Tens, hundreds and a thousand',
    titleTh: 'สิบ ร้อย และพัน',
    range: '10–1000',
    numbers: BIG_STEPS,
    builds: [
      {
        object: 'robot',
        objectTh: 'หุ่นยนต์',
        pieces: ROBOT,
        alive: {
          whole: 'robotBob',
          pieces: { 3: 'waveLeft', 4: 'waveRight', 6: 'blinkEye', 7: 'blinkEye', 8: 'antenna' },
        },
      },
      {
        object: 'car',
        objectTh: 'รถยนต์',
        pieces: CAR,
        alive: {
          pieces: { 1: 'wheelSpin', 2: 'wheelSpin', ...ALL(3, 9, 'carBounce') },
          extra: [
            <g key="road" className="roadDash">
              {[0, 20, 40, 60, 80, 100].map((x) => (
                <rect key={x} x={x} y={103} width={10} height={2} fill="#f8f9fa" />
              ))}
            </g>,
            <rect key="light" x={84} y={74} width={6} height={6} fill="#fff9db" className="glow" />,
          ],
        },
      },
      {
        object: 'train',
        objectTh: 'รถไฟ',
        pieces: TRAIN,
        alive: {
          pieces: ALL(1, 9, 'trainChug'),
          extra: [
            <circle key="s1" cx={16} cy={48} r={3.5} fill="#e9ecef" className="smoke" />,
            <circle key="s2" cx={16} cy={48} r={3.5} fill="#e9ecef" className="smoke" style={{ animationDelay: '0.8s' }} />,
            <circle key="s3" cx={16} cy={48} r={3.5} fill="#e9ecef" className="smoke" style={{ animationDelay: '1.6s' }} />,
            glowWindow('w1', 68, 66, 10, 10),
            glowWindow('w2', 82, 66, 10, 10),
          ],
        },
      },
    ],
  },
  {
    title: 'Numbers in between',
    titleTh: 'เลขที่อยู่ระหว่างกลาง',
    range: '21–999',
    numbers: COMPOUNDS,
    builds: [
      {
        object: 'castle',
        objectTh: 'ปราสาท',
        pieces: CASTLE,
        alive: {
          pieces: { 9: 'flag' },
          extra: [
            glowWindow('w1', 13, 56, 8, 11),
            glowWindow('w2', 79, 56, 8, 11),
            glowWindow('w3', 46, 46, 8, 12),
            ...stars,
          ],
        },
      },
      {
        object: 'temple',
        objectTh: 'วัด',
        pieces: TEMPLE,
        alive: {
          pieces: { 9: 'antenna' },
          extra: [
            glowWindow('door', 44, 64, 12, 18),
            ...[14, 50, 84].map((x, index) => (
              <g key={`lantern${x}`} className="lantern" style={{ animationDelay: `${index * 0.9}s` }}>
                <rect x={x - 3} y={96} width={6} height={7} rx={2} fill="#ff922b" />
                <rect x={x - 1.5} y={98} width={3} height={3} rx={1} fill="#ffe066" />
              </g>
            )),
          ],
        },
      },
      {
        object: 'lighthouse',
        objectTh: 'ประภาคาร',
        pieces: LIGHTHOUSE,
        alive: {
          pieces: { 9: 'waveBob' },
          extra: [
            <polygon key="beamR" points="57,19 100,6 100,34" fill="#fff3bf" className="beam" />,
            <polygon key="beamL" points="43,19 0,6 0,34" fill="#fff3bf" className="beam" style={{ animationDelay: '1.2s' }} />,
            <rect key="lamp" x={43} y={16} width={14} height={12} rx={1.5} fill="#fff9db" className="glow" />,
            ...stars,
          ],
        },
      },
    ],
  },
];
