import type { ReactElement } from 'react';

// Colors: a finished picture comes alive. The picture files stay as they are: once
// every colour is in, the game adds a class to some of their parts (found by the ids
// in public/assets/colors/*.svg) and draws a few extras on top. The class names are
// styled in Colors.module.css, under .alive.

export type AliveArt = {
  /** Class for the whole picture. */
  whole?: string;
  /** [CSS selector inside the picture, class to add]. */
  parts?: Array<[string, string]>;
  /** Shapes drawn over the picture (1024 × 1536, like the picture files). */
  extra?: ReactElement[];
};

/** A four-point star; `delay` in seconds staggers the twinkling. */
function sparkle(key: string, x: number, y: number, size: number, delay: number, fill = '#ffd23f') {
  const s = size;
  const t = size * 0.28;
  return (
    <polygon
      key={key}
      className="alive-sparkle"
      points={`${x},${y - s} ${x + t},${y - t} ${x + s},${y} ${x + t},${y + t} ${x},${y + s} ${x - t},${y + t} ${x - s},${y} ${x - t},${y - t}`}
      fill={fill}
      stroke="#1d1d1d"
      strokeWidth={6}
      strokeLinejoin="round"
      style={{ animationDelay: `${delay}s` }}
    />
  );
}

function note(key: string, x: number, y: number, delay: number) {
  return (
    <text
      key={key}
      className="alive-note"
      x={x}
      y={y}
      fontSize={90}
      fontWeight={900}
      fill="#2f7fe0"
      stroke="#1d1d1d"
      strokeWidth={4}
      style={{ animationDelay: `${delay}s` }}
    >
      ♪
    </text>
  );
}

function puff(key: string, x: number, y: number, delay: number) {
  return (
    <circle
      key={key}
      className="alive-puff"
      cx={x}
      cy={y}
      r={34}
      fill="#e9ecef"
      stroke="#1d1d1d"
      strokeWidth={6}
      style={{ animationDelay: `${delay}s` }}
    />
  );
}

function heart(key: string, x: number, y: number, delay: number) {
  return (
    <text key={key} className="alive-note" x={x} y={y} fontSize={80} style={{ animationDelay: `${delay}s` }}>
      ❤️
    </text>
  );
}

export const PICTURE_ALIVE: Record<string, AliveArt> = {
  // The tiger breathes, and hearts float up.
  tiger: {
    whole: 'alive-breathe',
    extra: [
      heart('h1', 150, 520, 0),
      heart('h2', 820, 460, 1.2),
      heart('h3', 760, 760, 2.2),
      sparkle('s1', 130, 200, 46, 0.3),
      sparkle('s2', 900, 230, 36, 1),
    ],
  },
  // The elephant flaps an ear and sprays water; the sun turns, the cloud drifts.
  elephant: {
    parts: [
      ['#part-red > ellipse', 'alive-ear'],
      ['#part-blue > path', 'alive-spray'],
      ['#part-yellow', 'alive-spin'],
      ['#part-white > path:first-of-type', 'alive-drift'],
    ],
  },
  // The parrot dances on its branch and sings; the leaves sway.
  parrot: {
    parts: [
      ['#part-blue, #part-red, #part-yellow, #part-orange, #details', 'alive-dance'],
      ['#part-green > path', 'alive-sway'],
    ],
    extra: [note('n1', 230, 420, 0), note('n2', 190, 360, 0.8), note('n3', 260, 330, 1.6)],
  },
  // The fish swims, bubbles rise and the seaweed sways.
  fish: {
    parts: [
      ['#part-orange, #part-white, #details', 'alive-swim'],
      ['#part-blue > circle', 'alive-bubble'],
      ['#part-green > path', 'alive-sway'],
    ],
  },
  // The butterfly flaps its wings and the flower turns.
  butterfly: {
    parts: [
      ['#part-orange > path:nth-of-type(1), #part-blue > path:nth-of-type(1)', 'alive-flapLeft'],
      ['#part-orange > path:nth-of-type(2), #part-blue > path:nth-of-type(2)', 'alive-flapRight'],
      ['#part-yellow > circle:nth-of-type(2), #part-yellow > circle:nth-of-type(4)', 'alive-spotLeft'],
      ['#part-yellow > circle:nth-of-type(3), #part-yellow > circle:nth-of-type(5)', 'alive-spotRight'],
      ['#part-red', 'alive-spin'],
    ],
    extra: [sparkle('s1', 700, 300, 40, 0), sparkle('s2', 820, 520, 30, 0.7), sparkle('s3', 160, 700, 34, 1.4)],
  },
  // The tuk-tuk's engine runs: it bounces, puffs smoke and the clouds drift.
  'tuk-tuk': {
    parts: [
      ['#part-red, #part-blue, #part-green, #part-yellow, #part-white > circle, #details > path', 'alive-bounce'],
      ['#part-white > path', 'alive-drift'],
    ],
    extra: [puff('p1', 120, 1050, 0), puff('p2', 120, 1050, 0.6), puff('p3', 120, 1050, 1.2)],
  },
};
