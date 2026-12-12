// Letter Crane: drawings of the 16 builds, each split into five pieces.
// Coordinates are "build space": x from -160 to 160, y from -260 (top) to 0 (the ground).
// Every piece is drawn in build space, so the whole object lines up; its box says where
// the piece sits (used to fit it on the crane and to fly it into its slot).
// The same drawing code also paints the blueprint: a Pen in ghost mode turns every body
// shape into a white outline and skips the small details.
import type * as Phaser from 'phaser';
import type { BuildId } from './builds';

export function shade(color: number, amount: number): number {
  const r = (color >> 16) & 255;
  const g = (color >> 8) & 255;
  const b = color & 255;
  const target = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  const mix = (value: number) => Math.round(value + (target - value) * t);
  return (mix(r) << 16) | (mix(g) << 8) | mix(b);
}

type Point = { x: number; y: number };

function points(flat: number[]): Point[] {
  const list: Point[] = [];
  for (let index = 0; index + 1 < flat.length; index += 2) list.push({ x: flat[index], y: flat[index + 1] });
  return list;
}

const GLASS = 0x9fd8ff;
const SKIN = 0xf1c27d;
const DARK = 0x2c3036;
const STEEL = 0x6c727a;
const GOLD = 0xf2c14e;
const WHITE = 0xf4f6fb;

/** Cartoon drawing helpers: filled shapes with a dark outline and a soft highlight. */
export class Pen {
  constructor(
    private readonly g: Phaser.GameObjects.Graphics,
    private readonly ghost = false,
  ) {}

  private body(color: number): void {
    if (this.ghost) {
      this.g.fillStyle(0xffffff, 0.2);
      this.g.lineStyle(2.5, 0xffffff, 0.8);
    } else {
      this.g.fillStyle(color, 1);
      this.g.lineStyle(3, shade(color, -0.45), 1);
    }
  }

  rect(x: number, y: number, w: number, h: number, color: number, r = 6): void {
    const { g } = this;
    const radius = Math.max(0, Math.min(r, w / 2, h / 2));
    this.body(color);
    if (radius > 0.5) {
      g.fillRoundedRect(x, y, w, h, radius);
      g.strokeRoundedRect(x, y, w, h, radius);
    } else {
      g.fillRect(x, y, w, h);
      g.strokeRect(x, y, w, h);
    }
    if (!this.ghost && w > 18 && h > 16) {
      const bandH = Math.min(6, h * 0.16);
      g.fillStyle(shade(color, 0.3), 1);
      g.fillRoundedRect(x + 5, y + 4, w - 10, bandH, Math.min(3, bandH / 2));
    }
  }

  circle(x: number, y: number, r: number, color: number): void {
    const { g } = this;
    this.body(color);
    g.fillCircle(x, y, r);
    g.strokeCircle(x, y, r);
    if (!this.ghost && r > 9) {
      g.fillStyle(shade(color, 0.35), 1);
      g.fillCircle(x - r * 0.38, y - r * 0.38, r * 0.2);
    }
  }

  ellipse(x: number, y: number, w: number, h: number, color: number): void {
    const { g } = this;
    this.body(color);
    g.fillEllipse(x, y, w, h);
    g.strokeEllipse(x, y, w, h);
    if (!this.ghost && w > 30 && h > 24) {
      g.fillStyle(shade(color, 0.3), 1);
      g.fillEllipse(x - w * 0.16, y - h * 0.28, w * 0.3, h * 0.14);
    }
  }

  poly(flat: number[], color: number): void {
    const list = points(flat);
    this.body(color);
    this.g.fillPoints(list, true);
    this.g.strokePoints(list, true, true);
  }

  /** A thick rounded stroke through points: trunks, tails, bicycle tubes. */
  tube(flat: number[], width: number, color: number): void {
    const { g } = this;
    const list = points(flat);
    const pass = (lineWidth: number, fill: number, alpha: number) => {
      g.lineStyle(lineWidth, fill, alpha);
      g.strokePoints(list, false, false);
      g.fillStyle(fill, alpha);
      list.forEach((point) => g.fillCircle(point.x, point.y, lineWidth / 2));
    };
    if (this.ghost) {
      pass(width, 0xffffff, 0.35);
      return;
    }
    pass(width + 6, shade(color, -0.45), 1);
    pass(width, color, 1);
  }

  wheel(x: number, y: number, r: number, rim = 0xc9d1dc): void {
    const { g } = this;
    this.circle(x, y, r, 0x2b2d33);
    if (this.ghost) return;
    g.fillStyle(rim, 1);
    g.fillCircle(x, y, r * 0.62);
    g.lineStyle(Math.max(1.5, r * 0.07), shade(rim, -0.35), 1);
    for (let spoke = 0; spoke < 8; spoke += 1) {
      const angle = (spoke / 8) * Math.PI * 2;
      g.lineBetween(x, y, x + Math.cos(angle) * r * 0.6, y + Math.sin(angle) * r * 0.6);
    }
    g.fillStyle(STEEL, 1);
    g.fillCircle(x, y, r * 0.18);
  }

  glass(x: number, y: number, w: number, h: number, r = 6): void {
    this.rect(x, y, w, h, GLASS, r);
    if (this.ghost) return;
    this.g.fillStyle(0xffffff, 0.55);
    this.g.fillPoints(points([x + w * 0.2, y + h - 3, x + w * 0.45, y + 3, x + w * 0.6, y + 3, x + w * 0.35, y + h - 3]), true);
  }

  // Details: no outline, and not part of the blueprint silhouette.

  dot(x: number, y: number, r: number, color: number, alpha = 1): void {
    if (this.ghost) return;
    this.g.fillStyle(color, alpha);
    this.g.fillCircle(x, y, r);
  }

  flat(x: number, y: number, w: number, h: number, color: number, r = 0): void {
    if (this.ghost) return;
    this.g.fillStyle(color, 1);
    if (r > 0) this.g.fillRoundedRect(x, y, w, h, Math.min(r, w / 2, h / 2));
    else this.g.fillRect(x, y, w, h);
  }

  flatPoly(flat: number[], color: number, alpha = 1): void {
    if (this.ghost) return;
    this.g.fillStyle(color, alpha);
    this.g.fillPoints(points(flat), true);
  }

  line(x1: number, y1: number, x2: number, y2: number, width: number, color: number): void {
    const { g } = this;
    if (this.ghost) {
      g.lineStyle(width, 0xffffff, 0.35);
    } else {
      g.lineStyle(width, color, 1);
    }
    g.lineBetween(x1, y1, x2, y2);
  }

  eye(x: number, y: number, r: number): void {
    this.dot(x, y, r, 0xffffff);
    this.dot(x + r * 0.15, y + r * 0.1, r * 0.55, 0x1d2b4f);
    this.dot(x - r * 0.1, y - r * 0.2, r * 0.22, 0xffffff);
  }

  smile(x: number, y: number, r: number): void {
    if (this.ghost) return;
    const { g } = this;
    g.lineStyle(2.5, 0x5a3a1a, 1);
    g.beginPath();
    g.arc(x, y, r, 0.2 * Math.PI, 0.8 * Math.PI, false);
    g.strokePath();
  }

  /** Scalloped fringe under a canopy. */
  fringe(x1: number, x2: number, y: number, color: number): void {
    for (let x = x1 + 7; x <= x2 - 5; x += 14) this.dot(x, y, 6, color);
  }

  waves(color: number): void {
    // The sea along the bottom of the build.
    const { g } = this;
    if (this.ghost) {
      this.rect(-160, -44, 320, 44, color, 8);
      return;
    }
    g.fillStyle(color, 1);
    g.fillRect(-160, -40, 320, 40);
    for (let x = -160; x < 160; x += 32) g.fillCircle(x + 16, -40, 16);
    g.fillStyle(shade(color, 0.35), 1);
    for (let x = -150; x <= 150; x += 32) g.fillEllipse(x + 12, -46, 16, 6);
    g.fillRect(-160, -22, 320, 4);
    g.fillStyle(shade(color, -0.2), 1);
    g.fillRect(-160, -8, 320, 8);
  }
}

/** Box: [left, top, right, bottom] in build space. */
export type PieceArt = { box: [number, number, number, number]; draw: (p: Pen) => void };

export type EndingKind =
  | 'drive'
  | 'walk'
  | 'stomp'
  | 'sail'
  | 'float'
  | 'launch'
  | 'takeoff'
  | 'fly'
  | 'rise'
  | 'dance'
  | 'glow'
  | 'dive';

export type FxKind = 'smoke' | 'steam' | 'fire' | 'water' | 'hearts' | 'notes' | 'lanterns';

export type BuildArt = {
  /** Pieces from back to front: later pieces are drawn on top. */
  pieces: PieceArt[];
  ending: EndingKind;
  /** Pieces that stay put while the rest drives, sails or flies away (the sea). */
  stay?: number[];
  /** Piece that spins during the ending (a rotor). */
  spin?: number;
  /** Little effect that keeps coming out of the build during its ending. */
  fx?: { kind: FxKind; x: number; y: number };
};

const water = (color = 0x2f8fd0): PieceArt => ({ box: [-160, -58, 160, 0], draw: (p) => p.waves(color) });

export const BUILD_ART: Record<BuildId, BuildArt> = {
  tuktuk: {
    ending: 'drive',
    fx: { kind: 'smoke', x: -140, y: -50 },
    pieces: [
      {
        box: [-140, -212, 104, -120],
        draw: (p) => {
          p.rect(-128, -190, 8, 66, 0x3a3f47, 3);
          p.rect(88, -190, 8, 54, 0x3a3f47, 3);
          p.rect(-140, -212, 244, 28, 0xef476f, 10);
          p.flat(-130, -202, 224, 5, 0xffd166, 2);
          p.fringe(-138, 102, -184, 0xffffff);
        },
      },
      {
        box: [-118, -66, 123, 0],
        draw: (p) => {
          p.rect(-118, -66, 236, 14, 0x3a3f47, 5);
          p.wheel(-75, -32, 32);
          p.wheel(95, -28, 28);
        },
      },
      {
        box: [-136, -130, 40, -56],
        draw: (p) => {
          p.poly([-132, -58, 40, -58, 40, -128, -118, -128, -136, -96], 0x2a7fd8);
          p.rect(-112, -122, 64, 30, 0xc0392b, 6);
          p.flat(-128, -86, 166, 8, 0xffd166, 3);
          p.dot(20, -70, 5, 0xffd166);
        },
      },
      {
        box: [38, -142, 140, -56],
        draw: (p) => {
          p.poly([38, -58, 128, -58, 136, -92, 104, -140, 38, -140], 0x2a8fd8);
          p.circle(120, -92, 10, 0xffe066);
          p.rect(100, -66, 40, 10, 0xc9d1dc, 4);
          p.flat(46, -100, 70, 7, 0xffd166, 3);
        },
      },
      {
        box: [-98, -188, 104, -122],
        draw: (p) => {
          p.circle(-80, -142, 17, SKIN);
          p.flat(-97, -160, 34, 9, 0x5a3a1a, 5);
          p.eye(-74, -146, 3.5);
          p.smile(-78, -142, 7);
          p.circle(76, -160, 14, SKIN);
          p.flat(62, -176, 28, 8, 0x1d2b4f, 4);
          p.poly([58, -140, 100, -140, 92, -186, 66, -186], GLASS);
          p.flatPoly([66, -142, 76, -142, 86, -182, 78, -182], 0xffffff, 0.5);
          p.circle(108, -150, 6, 0xc9d1dc);
        },
      },
    ],
  },

  boat: {
    ending: 'sail',
    stay: [4],
    fx: { kind: 'water', x: -150, y: -40 },
    pieces: [
      {
        box: [-96, -166, 56, -72],
        draw: (p) => {
          p.rect(-80, -150, 7, 78, 0x5a3a1a, 3);
          p.rect(40, -150, 7, 70, 0x5a3a1a, 3);
          p.rect(-96, -166, 152, 20, 0xf78c3b, 8);
          p.fringe(-94, 54, -146, 0xfff3b0);
        },
      },
      {
        box: [-162, -132, -104, -18],
        draw: (p) => {
          p.line(-128, -96, -156, -30, 6, 0x8a8f99);
          p.ellipse(-156, -30, 12, 28, 0xd4a017);
          p.rect(-140, -132, 9, 16, STEEL, 3);
          p.rect(-152, -120, 46, 34, STEEL, 6);
          p.dot(-129, -104, 5, 0xef476f);
        },
      },
      {
        box: [-126, -152, 162, -40],
        draw: (p) => {
          p.poly([-126, -92, 105, -92, 160, -150, 150, -104, 112, -40, -112, -40], 0xb5651d);
          p.flat(-112, -70, 236, 4, 0x8a4a14);
          p.flat(-118, -98, 226, 6, 0xd9a066, 3);
          [0xff5d8f, 0xffd166, 0xff5d8f, 0x2bb594].forEach((color, index) => p.dot(150 + index * 2, -140 + index * 10, 5, color));
        },
      },
      {
        box: [114, -204, 166, -92],
        draw: (p) => {
          p.rect(116, -204, 6, 112, 0x5a3a1a, 3);
          p.rect(122, -202, 42, 30, 0xffffff, 2);
          p.flat(122, -202, 42, 5, 0xd62828);
          p.flat(122, -192, 42, 10, 0x1d3f8a);
          p.flat(122, -177, 42, 5, 0xd62828);
        },
      },
      water(),
    ],
  },

  elephant: {
    ending: 'walk',
    fx: { kind: 'water', x: 158, y: -50 },
    pieces: [
      {
        box: [-130, -84, 98, 0],
        draw: (p) => {
          p.tube([-108, -118, -122, -80], 6, 0x6f7b90);
          p.ellipse(-124, -72, 12, 20, 0x4a5568);
          [-90, -52, 28, 64].forEach((x) => {
            p.rect(x, -84, 32, 84, 0x9aa6bb, 10);
            p.dot(x + 9, -6, 4, 0xffffff);
            p.dot(x + 23, -6, 4, 0xffffff);
          });
        },
      },
      { box: [-115, -170, 105, -60], draw: (p) => p.ellipse(-5, -115, 220, 110, 0x9aa6bb) },
      {
        box: [-70, -170, 40, -110],
        draw: (p) => {
          p.poly([-70, -168, 40, -168, 34, -112, -64, -112], 0xd64545);
          p.flat(-64, -122, 98, 6, GOLD);
          [-48, -24, 0, 24].forEach((x) => p.dot(x, -142, 5, GOLD));
        },
      },
      {
        box: [32, -205, 143, -100],
        draw: (p) => {
          p.ellipse(58, -140, 56, 80, 0x7f8ba0);
          p.dot(58, -140, 18, 0xf4a6b8, 0.6);
          p.circle(95, -150, 48, 0x9aa6bb);
          p.poly([84, -196, 106, -196, 95, -212], GOLD);
          p.eye(110, -164, 6);
          p.dot(122, -140, 7, 0xf4a6b8, 0.7);
        },
      },
      {
        box: [108, -140, 166, -44],
        draw: (p) => {
          p.poly([112, -118, 122, -112, 142, -98, 126, -108], 0xfff8e7);
          p.tube([126, -126, 138, -104, 146, -84, 150, -66, 158, -56], 24, 0x9aa6bb);
          p.flat(140, -100, 12, 3, 0x7f8ba0);
          p.flat(144, -82, 12, 3, 0x7f8ba0);
        },
      },
    ],
  },

  balloon: {
    ending: 'float',
    fx: { kind: 'fire', x: 0, y: -96 },
    pieces: [
      {
        box: [-52, -122, 52, -48],
        draw: (p) => {
          p.line(-32, -52, -50, -120, 3, 0x8a5a2b);
          p.line(32, -52, 50, -120, 3, 0x8a5a2b);
          p.line(-10, -52, -16, -120, 3, 0x8a5a2b);
          p.line(10, -52, 16, -120, 3, 0x8a5a2b);
          p.rect(-12, -96, 24, 16, STEEL, 4);
          p.flatPoly([-6, -96, 6, -96, 0, -112], 0xff8a1f);
        },
      },
      {
        box: [-44, -62, 44, 0],
        draw: (p) => {
          p.rect(-38, -54, 76, 54, 0xb5793e, 8);
          [-24, -8, 8, 24].forEach((x) => p.flat(x, -48, 3, 44, 0x8a5a2b));
          p.flat(-34, -30, 68, 3, 0x8a5a2b);
          p.rect(-44, -62, 88, 12, 0x8a5a2b, 5);
        },
      },
      { box: [-52, -134, 52, -110], draw: (p) => p.poly([-50, -132, 50, -132, 34, -112, -34, -112], 0xd64545) },
      {
        box: [-74, -262, 74, -126],
        draw: (p) => {
          p.poly([-62, -166, 62, -166, 50, -128, -50, -128], 0xef476f);
          p.circle(0, -190, 72, 0xef476f);
          p.flatPoly([-12, -262, 12, -262, 46, -190, 26, -128, -26, -128, -46, -190], 0xffd166);
          p.flatPoly([-4, -262, 4, -262, 14, -190, 8, -128, -8, -128, -14, -190], 0xef476f);
          p.dot(-34, -226, 10, 0xffffff, 0.35);
        },
      },
      {
        box: [-68, -274, 68, -176],
        draw: (p) => {
          p.rect(-68, -202, 136, 24, 0x2a8fd8, 5);
          [-46, -23, 0, 23, 46].forEach((x) => p.dot(x, -190, 4, 0xffffff));
          p.circle(0, -262, 10, GOLD);
        },
      },
    ],
  },

  train: {
    ending: 'drive',
    fx: { kind: 'steam', x: 83, y: -196 },
    pieces: [
      {
        box: [54, -194, 112, -124],
        draw: (p) => {
          p.poly([70, -126, 96, -126, 108, -182, 58, -182], 0x3a3f47);
          p.rect(54, -194, 58, 14, DARK, 4);
        },
      },
      {
        box: [-152, -188, -8, -54],
        draw: (p) => {
          p.rect(-140, -172, 120, 118, 0xef476f, 8);
          p.glass(-122, -152, 44, 38);
          p.flat(-136, -82, 112, 6, GOLD, 3);
          p.rect(-152, -188, 144, 18, 0x3a3f47, 6);
        },
      },
      {
        box: [-24, -132, 128, -54],
        draw: (p) => {
          p.rect(-24, -130, 150, 74, 0x2bb594, 30);
          p.flat(20, -129, 8, 72, GOLD);
          p.flat(72, -129, 8, 72, GOLD);
        },
      },
      {
        box: [-150, -64, 140, 0],
        draw: (p) => {
          p.rect(-150, -64, 290, 14, 0x3a3f47, 5);
          p.wheel(-110, -24, 24, 0xef476f);
          p.wheel(-50, -24, 24, 0xef476f);
          p.wheel(30, -30, 30, 0xef476f);
          p.wheel(98, -30, 30, 0xef476f);
          p.line(-110, -24, 98, -30, 5, 0xc9d1dc);
        },
      },
      {
        box: [12, -146, 160, -6],
        draw: (p) => {
          p.ellipse(30, -132, 36, 30, GOLD);
          p.poly([122, -56, 160, -8, 122, -8], 0xf2b705);
          p.circle(126, -108, 13, 0xffe066);
          p.rect(116, -126, 16, 6, DARK, 3);
        },
      },
    ],
  },

  robot: {
    ending: 'dance',
    fx: { kind: 'hearts', x: 0, y: -150 },
    pieces: [
      {
        box: [-106, -178, 106, -68],
        draw: (p) => {
          p.circle(-80, -160, 16, 0x8fa3bf);
          p.circle(80, -160, 16, 0x8fa3bf);
          p.rect(-104, -160, 26, 72, 0x8fa3bf, 12);
          p.rect(78, -160, 26, 72, 0x8fa3bf, 12);
          p.circle(-91, -84, 15, 0xff8a1f);
          p.circle(91, -84, 15, 0xff8a1f);
        },
      },
      {
        box: [-64, -86, 64, 0],
        draw: (p) => {
          p.rect(-46, -86, 28, 66, 0x8fa3bf, 8);
          p.rect(18, -86, 28, 66, 0x8fa3bf, 8);
          p.rect(-64, -24, 56, 24, 0x5b6b84, 10);
          p.rect(8, -24, 56, 24, 0x5b6b84, 10);
        },
      },
      {
        box: [-70, -178, 70, -78],
        draw: (p) => {
          p.rect(-70, -178, 140, 98, 0xc5d0e0, 16);
          p.rect(-46, -160, 92, 56, 0x2c3e50, 10);
          p.dot(-8, -138, 9, 0xff4d6d);
          p.dot(8, -138, 9, 0xff4d6d);
          p.flatPoly([-17, -134, 17, -134, 0, -114], 0xff4d6d);
          p.dot(-34, -94, 6, 0x2bb594);
          p.dot(-14, -94, 6, 0xffd166);
          p.dot(6, -94, 6, 0xef476f);
        },
      },
      {
        box: [-54, -238, 54, -172],
        draw: (p) => {
          p.rect(-14, -182, 28, 10, 0x8fa3bf, 3);
          p.rect(-52, -238, 104, 62, 0xc5d0e0, 14);
          p.circle(-22, -212, 13, 0xffffff);
          p.circle(22, -212, 13, 0xffffff);
          p.dot(-20, -210, 6, 0x1d2b4f);
          p.dot(24, -210, 6, 0x1d2b4f);
          p.flat(-24, -194, 48, 8, 0x2c3e50, 3);
          [-14, -4, 6, 16].forEach((x) => p.flat(x, -194, 2, 8, 0xc5d0e0));
        },
      },
      {
        box: [-66, -268, 66, -188],
        draw: (p) => {
          p.line(0, -238, 0, -256, 4, 0x5b6b84);
          p.circle(0, -258, 9, 0xef476f);
          p.rect(-66, -222, 14, 32, 0xff8a1f, 6);
          p.rect(52, -222, 14, 32, 0xff8a1f, 6);
        },
      },
    ],
  },

  temple: {
    ending: 'glow',
    fx: { kind: 'lanterns', x: 0, y: -140 },
    pieces: [
      {
        box: [-16, -260, 16, -205],
        draw: (p) => {
          p.poly([-14, -208, 14, -208, 3, -258, -3, -258], GOLD);
          p.flat(-12, -226, 24, 4, 0xd99a1e);
          p.flat(-9, -240, 18, 3, 0xd99a1e);
        },
      },
      {
        box: [-112, -138, 112, -44],
        draw: (p) => {
          p.rect(-112, -136, 224, 92, 0xfff1d6, 4);
          [-104, -60, 52, 96].forEach((x) => p.flat(x, -134, 8, 88, GOLD));
          p.rect(-22, -112, 44, 66, 0xc8323c, 20);
          p.flat(-1, -108, 2, 60, GOLD);
          p.rect(-86, -114, 24, 36, 0xc8323c, 6);
          p.rect(62, -114, 24, 36, 0xc8323c, 6);
        },
      },
      {
        box: [-152, -50, 152, 0],
        draw: (p) => {
          p.rect(-152, -26, 304, 26, 0xe8dcc4, 4);
          p.rect(-132, -50, 264, 26, 0xf3ead8, 4);
          p.flat(-30, -48, 60, 48, 0xd8cbb0);
          p.flat(-30, -34, 60, 3, 0xbfb08f);
          p.flat(-30, -18, 60, 3, 0xbfb08f);
        },
      },
      {
        box: [-172, -182, 172, -128],
        draw: (p) => {
          p.poly([-158, -130, 158, -130, 112, -178, -112, -178], 0xc8323c);
          p.flat(-150, -138, 300, 6, GOLD);
          p.poly([-158, -130, -146, -130, -172, -154], GOLD);
          p.poly([158, -130, 146, -130, 172, -154], GOLD);
        },
      },
      {
        box: [-118, -222, 118, -172],
        draw: (p) => {
          p.poly([-100, -176, 100, -176, 60, -214, -60, -214], 0xa8222c);
          p.flat(-94, -182, 188, 5, GOLD);
          p.poly([-100, -176, -90, -176, -116, -196], GOLD);
          p.poly([100, -176, 90, -176, 116, -196], GOLD);
        },
      },
    ],
  },

  rocket: {
    ending: 'launch',
    fx: { kind: 'fire', x: 0, y: -8 },
    pieces: [
      {
        box: [-84, -114, 84, -2],
        draw: (p) => {
          p.poly([-36, -112, -36, -30, -84, -2, -78, -64], 0xef476f);
          p.poly([36, -112, 36, -30, 84, -2, 78, -64], 0xef476f);
        },
      },
      {
        box: [-38, -142, 38, -14],
        draw: (p) => {
          p.poly([-24, -34, 24, -34, 32, -14, -32, -14], STEEL);
          p.rect(-38, -142, 76, 110, WHITE, 12);
          p.flat(-36, -66, 72, 10, 0x2a8fd8);
        },
      },
      {
        box: [-38, -210, 38, -136],
        draw: (p) => {
          p.rect(-38, -210, 76, 74, WHITE, 6);
          p.flat(-36, -146, 72, 6, 0xef476f);
        },
      },
      {
        box: [-38, -264, 38, -204],
        draw: (p) => p.poly([-38, -206, 38, -206, 30, -230, 14, -252, 0, -262, -14, -252, -30, -230], 0xef476f),
      },
      {
        box: [-24, -196, 24, -148],
        draw: (p) => {
          p.circle(0, -172, 22, 0xc9d1dc);
          p.circle(0, -172, 15, 0x7fc8ff);
          p.dot(-5, -177, 5, 0xffffff, 0.7);
        },
      },
    ],
  },

  bicycle: {
    ending: 'drive',
    fx: { kind: 'notes', x: 60, y: -180 },
    pieces: [
      { box: [-130, -96, -34, 0], draw: (p) => p.wheel(-82, -48, 46) },
      { box: [38, -96, 134, 0], draw: (p) => p.wheel(86, -48, 46) },
      {
        box: [-88, -134, 92, -42],
        draw: (p) => {
          const tube = 0x2bb594;
          p.tube([-82, -48, -6, -48], 9, tube);
          p.tube([-6, -48, -34, -128], 9, tube);
          p.tube([-82, -48, -34, -128], 9, tube);
          p.tube([-34, -128, 62, -128], 9, tube);
          p.tube([-6, -48, 62, -128], 9, tube);
          p.tube([62, -128, 86, -48], 9, tube);
        },
      },
      {
        box: [-62, -154, 24, -18],
        draw: (p) => {
          p.line(-34, -128, -38, -146, 6, 0x8a8f99);
          p.poly([-62, -152, -18, -152, -24, -140, -56, -140], DARK);
          p.circle(-6, -48, 12, 0xc9d1dc);
          p.line(-6, -48, 10, -26, 5, 0x8a8f99);
          p.rect(2, -30, 22, 8, DARK, 3);
          p.line(-6, -48, -22, -70, 5, 0x8a8f99);
          p.rect(-32, -76, 22, 8, DARK, 3);
        },
      },
      {
        box: [30, -178, 130, -120],
        draw: (p) => {
          p.line(62, -128, 58, -160, 6, 0x8a8f99);
          p.line(58, -160, 36, -166, 6, 0x8a8f99);
          p.circle(34, -166, 5, DARK);
          p.rect(72, -162, 56, 38, 0xd9a066, 6);
          p.flat(76, -146, 48, 3, 0xb5793e);
          p.flat(76, -136, 48, 3, 0xb5793e);
          p.dot(86, -166, 8, 0xff5d8f);
          p.dot(102, -170, 8, 0xffd166);
          p.dot(116, -165, 8, 0xef476f);
          p.dot(64, -170, 5, 0xffd166);
        },
      },
    ],
  },

  airplane: {
    ending: 'takeoff',
    fx: { kind: 'smoke', x: -40, y: -46 },
    pieces: [
      {
        box: [-160, -178, -92, -90],
        draw: (p) => {
          p.poly([-150, -100, -96, -100, -124, -176, -152, -176], 0x2a8fd8);
          p.ellipse(-128, -100, 62, 14, 0x2a8fd8);
        },
      },
      {
        box: [-48, -62, 96, 0],
        draw: (p) => {
          p.line(-30, -60, -30, -26, 6, 0x8a8f99);
          p.line(80, -60, 80, -24, 6, 0x8a8f99);
          p.wheel(-30, -18, 18);
          p.wheel(80, -16, 16);
        },
      },
      {
        box: [-150, -116, 110, -54],
        draw: (p) => {
          p.rect(-150, -114, 260, 58, WHITE, 29);
          for (let index = 0; index < 7; index += 1) p.dot(-100 + index * 28, -92, 7, 0x7fc8ff);
          p.flat(-140, -72, 246, 6, 0x2a8fd8, 3);
        },
      },
      {
        box: [-82, -82, 42, -32],
        draw: (p) => {
          p.poly([-50, -80, 40, -80, -10, -40, -80, -40], 0x9aa6bb);
          p.ellipse(-20, -44, 56, 24, STEEL);
          p.dot(6, -44, 8, DARK);
        },
      },
      {
        box: [78, -114, 158, -56],
        draw: (p) => {
          p.ellipse(118, -85, 80, 56, WHITE);
          p.poly([116, -106, 140, -102, 150, -90, 122, -92], GLASS);
          p.dot(156, -84, 4, 0xef476f);
        },
      },
    ],
  },

  dragon: {
    ending: 'fly',
    fx: { kind: 'fire', x: 166, y: -170 },
    pieces: [
      {
        box: [-88, -238, 22, -126],
        draw: (p) => {
          p.poly([-50, -130, 20, -130, 10, -236, -14, -190, -46, -224, -52, -172, -86, -200], 0x9467dc);
          p.line(-20, -132, 10, -232, 3, 0x6b46b0);
          p.line(-30, -132, -46, -220, 3, 0x6b46b0);
          p.line(-40, -132, -84, -198, 3, 0x6b46b0);
        },
      },
      {
        box: [-168, -116, -70, -40],
        draw: (p) => {
          p.tube([-80, -100, -110, -84, -135, -66, -148, -58], 24, 0x3fae5a);
          p.poly([-146, -74, -146, -42, -168, -58], 0xff8a1f);
        },
      },
      {
        box: [-62, -68, 72, 0],
        draw: (p) => {
          p.rect(-60, -68, 30, 68, 0x3fae5a, 10);
          p.rect(40, -68, 30, 68, 0x3fae5a, 10);
          [-56, -45, -34, 44, 55, 66].forEach((x) => p.dot(x, -3, 4, 0xffffff));
        },
      },
      {
        box: [-100, -182, 132, -52],
        draw: (p) => {
          p.tube([60, -112, 90, -142, 112, -162], 40, 0x3fae5a);
          p.ellipse(0, -100, 200, 96, 0x3fae5a);
          p.ellipse(12, -80, 150, 44, 0xf2d66b);
          [-60, -30, 0, 30].forEach((x) => p.flatPoly([x - 9, -146, x + 9, -146, x, -164], 0xff8a1f));
        },
      },
      {
        box: [86, -232, 166, -136],
        draw: (p) => {
          p.poly([100, -198, 110, -200, 96, -228], 0xffd166);
          p.poly([118, -204, 128, -204, 124, -230], 0xffd166);
          p.circle(120, -172, 34, 0x3fae5a);
          p.rect(126, -180, 38, 28, 0x3fae5a, 10);
          p.dot(156, -172, 3, 0x1d5e2c);
          p.eye(116, -184, 8);
          p.flat(132, -158, 28, 3, 0x1d5e2c);
        },
      },
    ],
  },

  helicopter: {
    ending: 'rise',
    spin: 4,
    fx: { kind: 'smoke', x: -150, y: -110 },
    pieces: [
      {
        box: [-164, -164, -48, -92],
        draw: (p) => {
          p.rect(-160, -112, 112, 18, 0xf2b705, 8);
          p.poly([-160, -112, -142, -112, -148, -150, -162, -150], 0xf2b705);
          p.circle(-150, -150, 12, STEEL);
          p.flat(-152, -162, 4, 24, DARK);
        },
      },
      {
        box: [-100, -44, 100, 0],
        draw: (p) => {
          p.line(-60, -10, -50, -42, 6, 0x3a3f47);
          p.line(60, -10, 50, -42, 6, 0x3a3f47);
          p.rect(-100, -14, 200, 10, 0x3a3f47, 5);
        },
      },
      {
        box: [-80, -142, 100, -38],
        draw: (p) => {
          p.ellipse(10, -90, 180, 104, 0xf2b705);
          p.flat(-66, -74, 152, 8, 0xef476f, 3);
          p.flat(-20, -128, 3, 70, 0xc79100);
        },
      },
      {
        box: [28, -126, 88, -74],
        draw: (p) => {
          p.circle(50, -100, 12, SKIN);
          p.flat(38, -114, 24, 9, 0xef476f, 4);
          p.ellipse(58, -100, 58, 52, GLASS);
          p.flatPoly([44, -84, 52, -120, 60, -120, 52, -84], 0xffffff, 0.5);
        },
      },
      {
        box: [-140, -168, 160, -140],
        draw: (p) => {
          p.rect(4, -156, 12, 18, 0x3a3f47, 3);
          p.rect(-140, -166, 300, 8, DARK, 4);
          p.ellipse(10, -160, 30, 12, STEEL);
        },
      },
    ],
  },

  castle: {
    ending: 'glow',
    fx: { kind: 'lanterns', x: 0, y: -120 },
    pieces: [
      {
        box: [-52, -254, 52, -80],
        draw: (p) => {
          p.line(0, -202, 0, -252, 4, 0x5a3a1a);
          p.poly([0, -252, 36, -242, 0, -230], 0xef476f);
          p.rect(-50, -190, 100, 110, 0xc9b8e8, 4);
          for (let index = 0; index < 5; index += 1) p.rect(-50 + index * 22, -204, 14, 16, 0xc9b8e8, 2);
          p.glass(-12, -172, 24, 32, 12);
        },
      },
      {
        box: [-128, -112, 128, 0],
        draw: (p) => {
          p.rect(-128, -96, 256, 96, 0xb9a4d6, 4);
          for (let index = 0; index < 11; index += 1) p.rect(-128 + index * 24, -110, 14, 16, 0xb9a4d6, 2);
          [-60, -30].forEach((y) => p.flat(-124, y, 248, 2, 0x9a85bc));
          p.rect(-30, -70, 60, 70, 0x5a3d2b, 28);
          [-16, 0, 16].forEach((x) => p.flat(x - 1, -66, 3, 64, 0x3a2a1c));
        },
      },
      {
        box: [-158, -174, -100, 0],
        draw: (p) => {
          p.rect(-158, -172, 58, 172, 0xa792cc, 6);
          p.glass(-139, -146, 20, 30, 10);
          p.glass(-139, -90, 20, 30, 10);
        },
      },
      {
        box: [100, -174, 158, 0],
        draw: (p) => {
          p.rect(100, -172, 58, 172, 0xa792cc, 6);
          p.glass(119, -146, 20, 30, 10);
          p.glass(119, -90, 20, 30, 10);
        },
      },
      {
        box: [-166, -262, 166, -168],
        draw: (p) => {
          p.poly([-166, -170, -92, -170, -129, -240], 0x2a8fd8);
          p.poly([92, -170, 166, -170, 129, -240], 0x2a8fd8);
          p.line(-129, -240, -129, -260, 3, 0x5a3a1a);
          p.line(129, -240, 129, -260, 3, 0x5a3a1a);
          p.poly([-129, -260, -108, -254, -129, -248], 0xffd166);
          p.poly([129, -260, 150, -254, 129, -248], 0xffd166);
        },
      },
    ],
  },

  giraffe: {
    ending: 'walk',
    fx: { kind: 'hearts', x: 120, y: -250 },
    pieces: [
      {
        box: [-118, -118, -80, -46],
        draw: (p) => {
          p.tube([-84, -112, -108, -66], 5, 0xc98a3a);
          p.ellipse(-110, -58, 14, 22, 0x6b4226);
        },
      },
      {
        box: [-70, -96, 74, 0],
        draw: (p) => {
          [-70, -44, 34, 58].forEach((x) => {
            p.rect(x, -96, 16, 96, 0xf2c14e, 6);
            p.flat(x, -12, 16, 12, 0x6b4226, 4);
          });
        },
      },
      {
        box: [-90, -150, 90, -74],
        draw: (p) => {
          p.ellipse(0, -112, 180, 74, 0xf2c14e);
          [
            [-50, -120, 12], [-20, -96, 10], [10, -126, 13], [40, -100, 10], [-62, -96, 8], [60, -124, 9],
          ].forEach(([x, y, r]) => p.dot(x, y, r, 0xc0782c));
        },
      },
      {
        box: [40, -238, 120, -118],
        draw: (p) => {
          p.poly([44, -126, 80, -140, 118, -222, 94, -232], 0xf2c14e);
          p.tube([46, -130, 96, -232], 4, 0x8a4f1c);
          [[76, -150, 7], [90, -180, 6], [102, -206, 5], [66, -136, 5]].forEach(([x, y, r]) => p.dot(x, y, r, 0xc0782c));
        },
      },
      {
        box: [84, -272, 152, -212],
        draw: (p) => {
          p.line(104, -244, 100, -264, 5, 0xc98a3a);
          p.line(116, -246, 118, -266, 5, 0xc98a3a);
          p.circle(100, -266, 5, 0x6b4226);
          p.circle(118, -268, 5, 0x6b4226);
          p.ellipse(92, -238, 22, 12, 0xe0a84a);
          p.ellipse(116, -232, 60, 36, 0xf2c14e);
          p.ellipse(138, -226, 26, 22, 0xe0a84a);
          p.dot(144, -230, 2.5, 0x6b4226);
          p.eye(114, -240, 5);
        },
      },
    ],
  },

  whale: {
    ending: 'dive',
    stay: [4],
    fx: { kind: 'water', x: 70, y: -140 },
    pieces: [
      {
        box: [-168, -172, -96, -84],
        draw: (p) => {
          p.tube([-100, -92, -122, -122], 22, 0x3d7fd9);
          p.poly([-124, -118, -166, -150, -138, -138, -120, -170, -110, -128], 0x3d7fd9);
        },
      },
      {
        box: [-120, -140, 120, -18],
        draw: (p) => {
          p.ellipse(0, -80, 240, 120, 0x3d7fd9);
          p.eye(72, -96, 7);
          p.dot(66, -136, 5, 0x2a5fa8);
        },
      },
      {
        box: [-70, -76, 112, -22],
        draw: (p) => {
          p.ellipse(22, -48, 176, 50, 0xbfe0ff);
          [-30, 0, 30, 60].forEach((x) => p.flat(x, -64, 3, 28, 0x9cc9f0));
          p.smile(88, -76, 16);
        },
      },
      {
        box: [26, -230, 114, -136],
        draw: (p) => {
          p.tube([66, -138, 70, -196], 14, 0x9fd8ff);
          p.circle(50, -206, 12, 0x9fd8ff);
          p.circle(70, -214, 14, 0x9fd8ff);
          p.circle(90, -206, 12, 0x9fd8ff);
          p.circle(36, -190, 8, 0x9fd8ff);
          p.circle(104, -190, 8, 0x9fd8ff);
        },
      },
      water(0x1f78c1),
    ],
  },

  dinosaur: {
    ending: 'stomp',
    fx: { kind: 'notes', x: 150, y: -200 },
    pieces: [
      {
        box: [-164, -134, -56, -46],
        draw: (p) => p.poly([-60, -132, -56, -90, -100, -76, -164, -48, -110, -100], 0x4caf50),
      },
      {
        box: [-50, -94, 62, 0],
        draw: (p) => {
          p.rect(-40, -94, 44, 90, 0x43a047, 16);
          p.rect(-50, -20, 64, 20, 0x388e3c, 8);
          p.rect(12, -80, 38, 76, 0x43a047, 14);
          p.rect(4, -20, 58, 20, 0x388e3c, 8);
          [-44, -32, -20, 10, 22, 34].forEach((x) => p.dot(x + 10, -2, 4, 0xffffff));
        },
      },
      {
        box: [-92, -190, 98, -64],
        draw: (p) => {
          p.poly([28, -150, 70, -188, 98, -162, 60, -108], 0x4caf50);
          p.ellipse(-10, -115, 164, 102, 0x4caf50);
          p.ellipse(14, -96, 92, 56, 0xc5e1a5);
        },
      },
      {
        box: [-84, -190, 86, -104],
        draw: (p) => {
          [[-70, -152], [-44, -166], [-16, -172], [12, -170], [40, -166]].forEach(([x, y]) =>
            p.poly([x - 11, y + 10, x + 11, y + 10, x, y - 14], 0xff8a1f),
          );
          p.tube([50, -120, 70, -110, 80, -122], 10, 0x43a047);
        },
      },
      {
        box: [56, -228, 160, -160],
        draw: (p) => {
          p.poly([64, -218, 140, -224, 158, -202, 150, -186, 96, -182, 76, -170, 58, -192], 0x4caf50);
          p.poly([96, -182, 150, -184, 140, -166, 96, -164], 0x43a047);
          [104, 116, 128, 140].forEach((x) => p.flatPoly([x, -184, x + 8, -184, x + 4, -176], 0xffffff));
          p.eye(96, -206, 8);
          p.dot(150, -212, 3, 0x1b5e20);
        },
      },
    ],
  },
};
