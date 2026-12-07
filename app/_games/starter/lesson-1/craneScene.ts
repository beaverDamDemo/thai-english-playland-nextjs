// Letter Crane: a tower crane on a Bangkok building site, drawn entirely in code.
// The player drags the hook over a letter block, lets go to grab it, drags it over the
// building and lets go to drop it. The rope swings like a pendulum, so moving fast makes
// the load sway. All game rules live here; React only shows the page around it.
import * as Phaser from 'phaser';
import {
  BLOCKS_PER_BUILDING,
  BUILDING_COLUMNS,
  BUILDINGS,
  letterInfo,
  type Card,
  type RoofStyle,
  type Round,
} from './letters';

export type CraneMode = 'landscape' | 'portrait';

export type CraneBridge = {
  /** CSS font family for letters (the page's rounded Fredoka font). */
  fontFamily: string;
  onReady: () => void;
  onRoundStart: (round: Round, index: number, total: number) => void;
  /** A block landed on the building: right or wrong letter. */
  onAttempt: (correct: boolean) => void;
  /** First time the player touches the crane in this visit. */
  onFirstTouch: () => void;
  onBuildingDone: () => void;
  speak: (texts: string[]) => void;
};

type Layout = {
  W: number;
  H: number;
  /** Block size. */
  S: number;
  groundY: number;
  /** Bottom chord of the jib, where the trolley runs. */
  jibY: number;
  mastX: number;
  trolleyMinX: number;
  trolleyMaxX: number;
  signCX: number;
  signTop: number;
  signW: number;
  signH: number;
  pileMinX: number;
  pileMaxX: number;
  buildingLeft: number;
  /** Where finished buildings stand in the background skyline, one spot per building. */
  skylineXs: number[];
  skylineScale: number;
};

const LAYOUTS: Record<CraneMode, Layout> = {
  landscape: {
    W: 1000,
    H: 700,
    S: 56,
    groundY: 650,
    jibY: 200,
    mastX: 72,
    trolleyMinX: 128,
    trolleyMaxX: 966,
    signCX: 440,
    signTop: 20,
    signW: 400,
    signH: 142,
    pileMinX: 132,
    pileMaxX: 566,
    buildingLeft: 690,
    skylineXs: [205, 330, 455, 580, 935],
    skylineScale: 0.42,
  },
  portrait: {
    W: 640,
    H: 860,
    S: 62,
    groundY: 808,
    jibY: 232,
    mastX: 40,
    trolleyMinX: 84,
    trolleyMaxX: 614,
    signCX: 340,
    signTop: 26,
    signW: 380,
    signH: 172,
    pileMinX: 66,
    pileMaxX: 414,
    buildingLeft: 440,
    skylineXs: [110, 215, 320, 425, 570],
    skylineScale: 0.36,
  },
};

/** Hook drawing: block at the rope end, then the hook; a carried load hangs below it. */
const HOOK_TIP = 30;
const LOAD_OFFSET = 34;
const ROPE_MIN = 30;
const GRAVITY = 2100;
/** How strongly trolley acceleration swings the rope (1 = full pendulum physics). */
const SWING_COUPLING = 0.4;

const BLOCK_COLORS = [0xef476f, 0xf78c3b, 0xf2b705, 0x2bb594, 0x2a8fd8, 0x9467dc];
const CRANE_YELLOW = 0xf6b619;
const CRANE_DARK = 0x6b4700;
const BLANK = 0xff8a1f;

type BlockState = 'pile' | 'held' | 'falling' | 'placed' | 'busy';

type Block = {
  letter: string;
  color: number;
  container: Phaser.GameObjects.Container;
  face: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  state: BlockState;
  x: number;
  y: number;
  rotation: number;
  vx: number;
  vy: number;
  spin: number;
  /** 0..1 blend from the pile pose to hanging on the hook. */
  grab: number;
  grabFromX: number;
  grabFromY: number;
  grabFromRotation: number;
  /** Building slot once placed. */
  slot: number;
};

/** lowering: empty hook going down to grab; placing: setting a carried block down. */
type HookMode = 'free' | 'lowering' | 'placing' | 'lifting' | 'auto';

/** Something on the sign, with its size (Phaser cannot measure Graphics). */
type Item = {
  object: Phaser.GameObjects.Components.Transform & Phaser.GameObjects.GameObject;
  width: number;
  height: number;
  dy?: number;
};
type Content = { container: Phaser.GameObjects.Container; width: number; height: number };

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function shade(color: number, amount: number): number {
  const c = Phaser.Display.Color.IntegerToColor(color);
  const mix = amount < 0 ? 0 : 255;
  const t = Math.abs(amount);
  return Phaser.Display.Color.GetColor(
    Math.round(c.red + (mix - c.red) * t),
    Math.round(c.green + (mix - c.green) * t),
    Math.round(c.blue + (mix - c.blue) * t),
  );
}

/** Small deterministic random numbers, so the background looks the same every visit. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

export class CraneScene extends Phaser.Scene {
  private readonly L: Layout;
  private readonly bridge: CraneBridge;
  private readonly zoomFactor: number;
  private readonly emojiFont: string;

  // Crane state. The angle is measured from straight down; positive swings right.
  private trolleyX = 0;
  private trolleyV = 0;
  private trolleyA = 0;
  private targetX = 0;
  private rope = 120;
  private ropeTarget = 120;
  private theta = 0;
  private omega = 0;
  private hookMode: HookMode = 'free';
  private pending: 'lower' | 'drop' | null = null;
  /** When the pending lower/drop was asked for (scene time, ms). */
  private pendingSince = 0;
  private dragging = false;
  private keys = { left: false, right: false, up: false, down: false };
  private autoDone: (() => void) | null = null;
  private autoStartedAt = 0;

  private held: Block | null = null;
  private pile: Block[] = [];
  private falling: Block[] = [];
  private placed: Block[] = [];
  private touched = false;
  private hintVisible = false;

  private buildingIndex = 0;
  private rounds: Round[] = [];
  private roundIndex = 0;
  private locked = true;
  /** Bumped on every new building, so callbacks from an older one do nothing. */
  private generation = 0;

  private hookGfx!: Phaser.GameObjects.Graphics;
  private hintGfx!: Phaser.GameObjects.Graphics;
  private ghostGfx!: Phaser.GameObjects.Graphics;
  private skylineGfx!: Phaser.GameObjects.Graphics;
  private buildingLayer!: Phaser.GameObjects.Container;
  private roof: Phaser.GameObjects.Container | null = null;
  private sign!: Phaser.GameObjects.Container;
  private signContent: Phaser.GameObjects.Container | null = null;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(mode: CraneMode, bridge: CraneBridge, zoomFactor: number) {
    super({ key: 'CraneScene' });
    this.L = LAYOUTS[mode];
    this.bridge = bridge;
    this.zoomFactor = zoomFactor;
    this.emojiFont = `${bridge.fontFamily}, 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`;
  }

  static size(mode: CraneMode) {
    return { width: LAYOUTS[mode].W, height: LAYOUTS[mode].H };
  }

  // ---------------------------------------------------------------- setup

  create(): void {
    const { L } = this;
    const camera = this.cameras.main;
    camera.setZoom(this.zoomFactor);
    camera.centerOn(L.W / 2, L.H / 2);

    const spark = this.make.graphics({ x: 0, y: 0 }, false);
    spark.fillStyle(0xffffff, 1);
    spark.fillCircle(8, 8, 8);
    spark.generateTexture('crane-spark', 16, 16);
    spark.destroy();

    this.drawSky();
    this.skylineGfx = this.add.graphics().setDepth(5);
    this.drawGround();
    this.buildingLayer = this.add.container(0, 0).setDepth(40);
    this.ghostGfx = this.add.graphics().setDepth(41);
    this.drawMast();
    this.hookGfx = this.add.graphics().setDepth(75);
    this.hintGfx = this.add.graphics().setDepth(76);
    this.drawJib();
    this.createSign();

    // Saturated colours with normal blending: additive sparks vanish against a bright sky.
    this.sparks = this.add.particles(0, 0, 'crane-spark', {
      speed: { min: 110, max: 320 },
      lifespan: { min: 900, max: 1400 },
      scale: { start: 1.3, end: 0.2 },
      // Stay bright most of their life, then fade: reads as fireworks, not dust.
      alpha: { start: 1, end: 0, ease: 'Cubic.easeIn' },
      gravityY: 260,
      tint: [0xff3d6e, 0xffb703, 0x3a86ff, 0x2ec4b6, 0x8338ec, 0xfb5607],
      emitting: false,
    });
    this.sparks.setDepth(100);

    this.trolleyX = (L.pileMinX + L.pileMaxX) / 2;
    this.targetX = this.trolleyX;
    this.rope = this.ropeTarget = this.clearRope();

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);
    this.input.on('pointerupoutside', this.onPointerUp, this);

    this.bridge.onReady();
  }

  private text(
    x: number,
    y: number,
    value: string,
    size: number,
    color: string,
    options: Partial<Phaser.Types.GameObjects.Text.TextStyle> = {},
  ): Phaser.GameObjects.Text {
    return this.add
      .text(x, y, value, {
        fontFamily: this.emojiFont,
        fontSize: `${size}px`,
        fontStyle: '700',
        color,
        resolution: this.zoomFactor,
        ...options,
      })
      .setOrigin(0.5);
  }

  // ---------------------------------------------------------------- drawing: scenery

  private drawSky(): void {
    const { W, H, groundY } = this.L;
    const g = this.add.graphics().setDepth(0);
    const top = Phaser.Display.Color.ValueToColor(0x7cc6ee);
    const bottom = Phaser.Display.Color.ValueToColor(0xffe6bf);
    const bands = 32;
    for (let index = 0; index < bands; index += 1) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(top, bottom, bands - 1, index);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, (groundY / bands) * index, W, groundY / bands + 1);
    }
    g.fillStyle(0xffe6bf, 1);
    g.fillRect(0, groundY - 2, W, H - groundY + 2);

    // Afternoon sun with a soft glow.
    const sunX = W * 0.86;
    const sunY = groundY * 0.2;
    [70, 52, 38].forEach((radius, index) => {
      g.fillStyle(0xfff4c2, [0.18, 0.3, 1][index]);
      g.fillCircle(sunX, sunY, radius);
    });
    g.fillStyle(0xffd75e, 1);
    g.fillCircle(sunX, sunY, 30);

    // Clouds drift slowly across the sky.
    const random = seeded(11);
    for (let index = 0; index < 4; index += 1) {
      const cloud = this.add.graphics().setDepth(1);
      const width = 70 + random() * 60;
      cloud.fillStyle(0xffffff, 0.85);
      cloud.fillEllipse(0, 0, width, 26);
      cloud.fillCircle(-width * 0.18, -10, 18);
      cloud.fillCircle(width * 0.12, -14, 22);
      cloud.x = random() * W;
      cloud.y = 50 + random() * groundY * 0.32;
      const speed = 6 + random() * 6;
      const drift = () => {
        this.tweens.add({
          targets: cloud,
          x: W + 150,
          duration: ((W + 150 - cloud.x) / speed) * 1000,
          onComplete: () => {
            cloud.x = -150;
            drift();
          },
        });
      };
      drift();
    }

    // Faraway city: pale towers and a temple spire on the horizon.
    const far = this.add.graphics().setDepth(2);
    const horizon = groundY - 30;
    far.fillStyle(0xcadde9, 1);
    let x = -10;
    while (x < W + 10) {
      const width = 24 + random() * 40;
      const height = 30 + random() * (groundY * 0.2);
      far.fillRect(x, horizon - height, width, height + 30);
      if (random() < 0.2) far.fillRect(x + width / 2 - 1.5, horizon - height - 14, 3, 14);
      x += width + 6 + random() * 22;
    }
    // A temple prang, rounded and tiered like Wat Arun, on the horizon.
    const prangX = W * 0.6;
    far.fillStyle(0xb8d0df, 1);
    far.fillRect(prangX - 54, horizon - 12, 108, 12);
    far.fillRect(prangX - 42, horizon - 24, 84, 12);
    for (let tier = 0; tier < 7; tier += 1) {
      const width = 56 - tier * 7;
      const y = horizon - 24 - tier * 15;
      far.fillRoundedRect(prangX - width / 2, y - 16, width, 17, 6);
    }
    far.fillTriangle(prangX - 9, horizon - 128, prangX + 9, horizon - 128, prangX, horizon - 160);
    far.fillRect(prangX - 1.5, horizon - 182, 3, 26);
    // Two small side prangs.
    [-1, 1].forEach((side) => {
      const sx = prangX + side * 62;
      for (let tier = 0; tier < 4; tier += 1) {
        const width = 24 - tier * 4;
        far.fillRoundedRect(sx - width / 2, horizon - 12 - (tier + 1) * 11, width, 12, 4);
      }
      far.fillTriangle(sx - 4, horizon - 56, sx + 4, horizon - 56, sx, horizon - 74);
    });
  }

  private drawGround(): void {
    const { W, H, groundY } = this.L;
    // Site hoarding behind the work area.
    const fence = this.add.graphics().setDepth(8);
    const fenceTop = groundY - 34;
    for (let x = 0, index = 0; x < W; x += 64, index += 1) {
      fence.fillStyle(index % 2 ? 0x2d6fb3 : 0x3a80c4, 1);
      fence.fillRect(x, fenceTop, 64, 34);
      fence.fillStyle(0xffffff, 0.85);
      fence.fillRect(x, fenceTop + 12, 64, 5);
    }
    fence.fillStyle(0x1f4f82, 1);
    fence.fillRect(0, fenceTop - 3, W, 4);

    const ground = this.add.graphics().setDepth(9);
    ground.fillStyle(0xc98f58, 1);
    ground.fillRect(0, groundY, W, H - groundY);
    ground.fillStyle(0xb67c47, 1);
    ground.fillRect(0, groundY, W, 6);
    const random = seeded(5);
    for (let index = 0; index < 60; index += 1) {
      ground.fillStyle(random() < 0.5 ? 0xb07440 : 0xd9a671, 0.8);
      ground.fillEllipse(random() * W, groundY + 12 + random() * (H - groundY - 16), 4 + random() * 10, 3);
    }

    // Traffic cones next to the building.
    const cone = (x: number) => {
      ground.fillStyle(0xff7a1a, 1);
      ground.fillTriangle(x - 10, groundY + 2, x + 10, groundY + 2, x, groundY - 26);
      ground.fillStyle(0xffffff, 1);
      ground.fillRect(x - 6, groundY - 13, 12, 4);
      ground.fillStyle(0x3b3b3b, 1);
      ground.fillRect(x - 13, groundY, 26, 4);
    };
    const buildingRight = this.L.buildingLeft + BUILDING_COLUMNS * this.L.S;
    if (buildingRight + 34 < W) cone(buildingRight + 22);
    cone(this.L.buildingLeft - 26);

    // Foundation slab of the building.
    const slab = this.add.graphics().setDepth(39);
    slab.fillStyle(0x8d939c, 1);
    slab.fillRect(this.L.buildingLeft - 10, groundY - 4, BUILDING_COLUMNS * this.L.S + 20, 10);
    slab.fillStyle(0x6c727a, 1);
    slab.fillRect(this.L.buildingLeft - 10, groundY + 4, BUILDING_COLUMNS * this.L.S + 20, 3);
  }

  /** Finished buildings stand in the background, so the city grows visit by visit. */
  private drawSkyline(finished: boolean[]): void {
    const { L } = this;
    const g = this.skylineGfx;
    g.clear();
    finished.forEach((done, index) => {
      if (!done || index === this.buildingIndex) return;
      const k = L.skylineScale;
      const width = BUILDING_COLUMNS * L.S * k;
      const height = (BLOCKS_PER_BUILDING / BUILDING_COLUMNS) * L.S * k;
      const cx = L.skylineXs[index];
      const baseY = L.groundY - 30;
      const body = shade(BUILDINGS[index].color, -0.12);
      g.fillStyle(body, 1);
      g.fillRect(cx - width / 2, baseY - height, width, height);
      g.fillStyle(shade(body, -0.25), 1);
      g.fillRect(cx + width / 2 - 4, baseY - height, 4, height);
      const cell = L.S * k;
      for (let row = 0; row < 6; row += 1) {
        for (let column = 0; column < BUILDING_COLUMNS; column += 1) {
          g.fillStyle(0xffe49a, 1);
          g.fillRect(cx - width / 2 + column * cell + cell * 0.22, baseY - (row + 1) * cell + cell * 0.22, cell * 0.56, cell * 0.56);
        }
      }
      drawRoof(g, cx, baseY - height, width, BUILDINGS[index].roof, k);
    });
  }

  // ---------------------------------------------------------------- drawing: crane

  private drawMast(): void {
    const { mastX, jibY, groundY } = this.L;
    const g = this.add.graphics().setDepth(45);
    const half = 15;
    // Concrete base.
    g.fillStyle(0x8d939c, 1);
    g.fillRect(mastX - 30, groundY - 12, 60, 18);
    g.fillStyle(0x767c85, 1);
    g.fillRect(mastX - 30, groundY - 12, 60, 4);
    // Lattice mast.
    g.lineStyle(5, CRANE_DARK, 1);
    g.lineBetween(mastX - half, groundY - 12, mastX - half, jibY);
    g.lineBetween(mastX + half, groundY - 12, mastX + half, jibY);
    g.lineStyle(4, CRANE_YELLOW, 1);
    g.lineBetween(mastX - half, groundY - 12, mastX - half, jibY);
    g.lineBetween(mastX + half, groundY - 12, mastX + half, jibY);
    g.lineStyle(2.5, CRANE_YELLOW, 1);
    const step = 30;
    for (let y = groundY - 12; y > jibY + 4; y -= step) {
      const next = Math.max(jibY + 4, y - step);
      g.lineBetween(mastX - half, y, mastX + half, next);
      g.lineBetween(mastX - half, next, mastX + half, next);
    }
    // Operator cab under the jib.
    g.fillStyle(0xf2f2f2, 1);
    g.fillRoundedRect(mastX + half - 2, jibY + 2, 36, 32, 5);
    g.fillStyle(0x7fc8ff, 1);
    g.fillRoundedRect(mastX + half + 4, jibY + 8, 24, 14, 3);
    g.lineStyle(2, 0x5a5a5a, 1);
    g.strokeRoundedRect(mastX + half - 2, jibY + 2, 36, 32, 5);
  }

  private drawJib(): void {
    const { mastX, jibY, W } = this.L;
    const g = this.add.graphics().setDepth(80);
    const top = jibY - 24;
    const left = Math.max(4, mastX - 70);
    const right = W - 10;
    // Counterweight.
    g.fillStyle(0x8d939c, 1);
    g.fillRect(left, jibY - 2, Math.min(44, mastX - left - 18), 30);
    g.fillStyle(0x6c727a, 1);
    g.fillRect(left, jibY + 18, Math.min(44, mastX - left - 18), 10);
    // Chords.
    g.lineStyle(6, CRANE_DARK, 1);
    g.lineBetween(left, top, right, top);
    g.lineBetween(left, jibY, right, jibY);
    g.lineStyle(4, CRANE_YELLOW, 1);
    g.lineBetween(left, top, right, top);
    g.lineBetween(left, jibY, right, jibY);
    // Zig-zag lattice.
    g.lineStyle(2.5, CRANE_YELLOW, 1);
    const step = 26;
    for (let x = left, up = true; x < right; x += step, up = !up) {
      const next = Math.min(right, x + step);
      g.lineBetween(x, up ? jibY : top, next, up ? top : jibY);
    }
    // Mast head above the jib and the end cap.
    g.fillStyle(CRANE_YELLOW, 1);
    g.fillRect(mastX - 17, top - 6, 34, jibY - top + 10);
    g.lineStyle(2, CRANE_DARK, 1);
    g.strokeRect(mastX - 17, top - 6, 34, jibY - top + 10);
    g.fillStyle(0xff4d4d, 1);
    g.fillCircle(right - 2, top - 2, 4);
  }

  private drawHook(time: number): void {
    const { jibY, S } = this.L;
    const g = this.hookGfx;
    g.clear();
    const { x: hx, y: hy } = this.hookPos();
    const sin = Math.sin(this.theta);
    const cos = Math.cos(this.theta);
    // Point in the hook's own frame (x right, y down the rope) to world space.
    const P = (px: number, py: number) => ({ x: hx + px * cos + py * sin, y: hy - px * sin + py * cos });

    // Trolley riding on the bottom chord.
    g.fillStyle(0x4a4f57, 1);
    g.fillRoundedRect(this.trolleyX - 17, jibY - 5, 34, 13, 3);
    g.fillStyle(0x2c3036, 1);
    g.fillCircle(this.trolleyX - 10, jibY - 5, 4);
    g.fillCircle(this.trolleyX + 10, jibY - 5, 4);

    // Two rope falls.
    g.lineStyle(2, 0x2c3036, 1);
    const a = P(-4, 0);
    const b = P(4, 0);
    g.lineBetween(this.trolleyX - 4, jibY + 8, a.x, a.y);
    g.lineBetween(this.trolleyX + 4, jibY + 8, b.x, b.y);

    // Hook block with hazard stripes.
    const corners = [P(-13, 0), P(13, 0), P(13, 17), P(-13, 17)];
    g.fillStyle(CRANE_YELLOW, 1);
    g.fillPoints(corners, true);
    g.lineStyle(3, 0x222222, 1);
    g.lineBetween(P(-8, 2).x, P(-8, 2).y, P(-2, 15).x, P(-2, 15).y);
    g.lineBetween(P(3, 2).x, P(3, 2).y, P(9, 15).x, P(9, 15).y);
    g.lineStyle(2, 0x222222, 1);
    g.strokePoints(corners, true);

    // The hook itself.
    g.lineStyle(4, 0x3a3f47, 1);
    const shank = P(0, 17);
    const bend = P(0, 23);
    g.lineBetween(shank.x, shank.y, bend.x, bend.y);
    // J-shaped hook: down the shank, round the bottom, tip pointing up.
    g.beginPath();
    for (let step = 0; step <= 12; step += 1) {
      const angle = Math.PI - (step / 12) * (Math.PI + 0.5);
      const point = P(5 + Math.cos(angle) * 5, 23 + Math.sin(angle) * 5);
      if (step === 0) g.moveTo(point.x, point.y);
      else g.lineTo(point.x, point.y);
    }
    g.strokePath();

    // Chains to a carried block.
    if (this.held && this.held.grab > 0.5) {
      g.lineStyle(2, 0x3a3f47, 1);
      const ring = P(0, HOOK_TIP - 2);
      const leftCorner = P(-S / 2 + 6, LOAD_OFFSET);
      const rightCorner = P(S / 2 - 6, LOAD_OFFSET);
      g.lineBetween(ring.x, ring.y, leftCorner.x, leftCorner.y);
      g.lineBetween(ring.x, ring.y, rightCorner.x, rightCorner.y);
    }

    // First visit: a soft pulse around the hook says "touch me".
    this.hintGfx.clear();
    if (this.hintVisible && !this.locked) {
      const phase = (time % 1300) / 1300;
      const center = P(0, 12);
      this.hintGfx.lineStyle(4, 0xffffff, 0.9 * (1 - phase));
      this.hintGfx.strokeCircle(center.x, center.y, 24 + phase * 26);
      this.hintGfx.lineStyle(3, 0xff8a1f, 0.7 * (1 - phase));
      this.hintGfx.strokeCircle(center.x, center.y, 20 + phase * 18);
    }
  }

  // ---------------------------------------------------------------- the sign

  private createSign(): void {
    const { signCX, signTop, signW, signH, jibY } = this.L;
    this.sign = this.add.container(signCX, signTop + signH / 2).setDepth(90);
    const board = this.add.graphics();
    // Posts down to the jib.
    board.fillStyle(CRANE_DARK, 1);
    board.fillRect(-signW * 0.3 - 4, signH / 2 - 4, 8, jibY - 24 - (signTop + signH) + 6);
    board.fillRect(signW * 0.3 - 4, signH / 2 - 4, 8, jibY - 24 - (signTop + signH) + 6);
    // Board with a hazard-stripe frame.
    board.fillStyle(0x222222, 1);
    board.fillRoundedRect(-signW / 2, -signH / 2, signW, signH, 16);
    board.fillStyle(CRANE_YELLOW, 1);
    board.fillRoundedRect(-signW / 2 + 5, -signH / 2 + 5, signW - 10, signH - 10, 12);
    board.fillStyle(0xfffdf5, 1);
    board.fillRoundedRect(-signW / 2 + 13, -signH / 2 + 13, signW - 26, signH - 26, 9);
    board.fillStyle(0x9a8f73, 1);
    [-1, 1].forEach((sx) =>
      [-1, 1].forEach((sy) => board.fillCircle(sx * (signW / 2 - 9), sy * (signH / 2 - 9), 2.5)),
    );
    this.sign.add(board);
  }

  private blankBox(width: number, height: number): Phaser.GameObjects.Graphics {
    const g = this.add.graphics();
    g.fillStyle(BLANK, 0.16);
    g.fillRoundedRect(-width / 2, -height / 2, width, height, 8);
    g.lineStyle(4, BLANK, 1);
    const dash = 9;
    const gap = 6;
    const edge = (x1: number, y1: number, x2: number, y2: number) => {
      const length = Math.hypot(x2 - x1, y2 - y1);
      for (let d = 0; d < length; d += dash + gap) {
        const t1 = d / length;
        const t2 = Math.min(1, (d + dash) / length);
        g.lineBetween(x1 + (x2 - x1) * t1, y1 + (y2 - y1) * t1, x1 + (x2 - x1) * t2, y1 + (y2 - y1) * t2);
      }
    };
    edge(-width / 2, -height / 2, width / 2, -height / 2);
    edge(width / 2, -height / 2, width / 2, height / 2);
    edge(width / 2, height / 2, -width / 2, height / 2);
    edge(-width / 2, height / 2, -width / 2, -height / 2);
    this.tweens.add({ targets: g, alpha: 0.45, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    return g;
  }

  /** Lays items out in a row centred on (0, 0); each item says how big it is. */
  private row(items: Item[], gap: number): Content {
    const container = this.add.container(0, 0);
    const width = items.reduce((sum, item) => sum + item.width, 0) + gap * (items.length - 1);
    let x = -width / 2;
    let height = 0;
    items.forEach((item) => {
      item.object.x = x + item.width / 2;
      item.object.y = item.dy ?? 0;
      container.add(item.object);
      height = Math.max(height, item.height + 2 * Math.abs(item.dy ?? 0));
      x += item.width + gap;
    });
    return { container, width, height };
  }

  private textItem(value: string, size: number, color: string, options: Partial<Phaser.Types.GameObjects.Text.TextStyle> = {}): Item {
    const label = this.text(0, 0, value, size, color, options);
    return { object: label, width: label.width, height: label.height };
  }

  private boxItem(width: number, height: number, dy = 0): Item {
    return { object: this.blankBox(width, height), width, height, dy };
  }

  private cardContent(card: Card): Content {
    const ink = '#1d2b4f';
    if (card.kind === 'letter') return this.row([this.textItem(card.letter, 112, ink)], 0);
    if (card.kind === 'case') {
      // Big letter, an arrow, and a small empty box: "find the small one".
      return this.row(
        [this.textItem(card.letter, 112, ink), { ...this.textItem('→', 56, '#8a8f99'), dy: 6 }, this.boxItem(50, 54, 22)],
        16,
      );
    }
    if (card.kind === 'sound') {
      const word = this.row([this.boxItem(46, 62, 6), this.textItem(card.rest, 66, ink)], 6);
      return this.row(
        [this.textItem(card.emoji, 82, ink), { object: word.container, width: word.width, height: word.height }],
        20,
      );
    }
    const items = card.sequence.map((letter) => {
      if (letter === null) return this.boxItem(64, 84);
      const item = this.textItem(letter, 88, ink);
      return { ...item, width: Math.max(48, item.width) };
    });
    return this.row(items, 16);
  }

  private successContent(round: Round): Content {
    if (round.card.kind === 'order') {
      const letters = round.card.sequence.map((letter) => letter ?? round.answer);
      return this.row(
        letters.map((letter) => {
          const item = this.textItem(letter, 88, letter === round.answer ? '#1f9d55' : '#1d2b4f');
          return { ...item, width: Math.max(48, item.width) };
        }),
        16,
      );
    }
    const info = letterInfo(round.answer);
    const top = this.row([this.textItem(`${info.upper}${info.lower}`, 84, '#1f9d55'), this.textItem(info.emoji, 66, '#1d2b4f')], 18);
    const words = this.textItem(`${info.word} · ${info.th}`, 32, '#1d2b4f', { fontStyle: '600' });
    const gap = 2;
    const height = top.height + gap + words.height;
    top.container.y = -height / 2 + top.height / 2;
    words.object.y = height / 2 - words.height / 2;
    const container = this.add.container(0, 0, [top.container, words.object]);
    return { container, width: Math.max(top.width, words.width), height };
  }

  private buildingDoneContent(): Content {
    const letters = BUILDINGS[this.buildingIndex].letters;
    return this.row(
      letters.map((letter, index) =>
        this.textItem(letter, 84, `#${BLOCK_COLORS[index % BLOCK_COLORS.length].toString(16).padStart(6, '0')}`, {
          stroke: '#1d2b4f',
          strokeThickness: 6,
        }),
      ),
      12,
    );
  }

  /** Flip the sign to new content, scaled down if it is too wide or too tall. */
  private showOnSign(content: Content): void {
    const { signW, signH } = this.L;
    const old = this.signContent;
    const { container } = content;
    this.signContent = container;
    const fit = Math.min(1, (signW - 52) / Math.max(1, content.width), (signH - 34) / Math.max(1, content.height));
    container.setScale(fit, 0);
    this.sign.add(container);
    if (old) {
      this.tweens.add({
        targets: old,
        scaleY: 0,
        duration: 140,
        ease: 'Quad.easeIn',
        onComplete: () => old.destroy(),
      });
    }
    this.tweens.add({ targets: container, scaleY: fit, duration: 220, delay: old ? 130 : 0, ease: 'Back.easeOut' });
  }

  private shakeSign(): void {
    this.tweens.add({
      targets: this.sign,
      angle: { from: -3, to: 3 },
      duration: 70,
      yoyo: true,
      repeat: 2,
      onComplete: () => this.sign.setAngle(0),
    });
  }

  // ---------------------------------------------------------------- blocks

  private makeBlock(letter: string, color: number, x: number, y: number): Block {
    const { S } = this.L;
    const container = this.add.container(x, y).setDepth(50);
    const face = this.add.graphics();
    drawBlockFace(face, S, color);
    const descender = /[gjpqy]/.test(letter);
    const label = this.text(0, descender ? -S * 0.08 : 0, letter, S * 0.68, '#ffffff', {
      stroke: `#${shade(color, -0.5).toString(16).padStart(6, '0')}`,
      strokeThickness: 7,
    });
    container.add([face, label]);
    return {
      letter,
      color,
      container,
      face,
      label,
      state: 'busy',
      x,
      y,
      rotation: 0,
      vx: 0,
      vy: 0,
      spin: 0,
      grab: 0,
      grabFromX: x,
      grabFromY: y,
      grabFromRotation: 0,
      slot: -1,
    };
  }

  private syncBlock(block: Block): void {
    block.container.setPosition(block.x, block.y);
    block.container.setRotation(block.rotation);
  }

  /** Free spot on the ground near x, so dropped blocks never sit inside each other. */
  private freePileX(x: number, ignore: Block | null = null): number {
    const { S, pileMinX, pileMaxX } = this.L;
    const min = pileMinX + S / 2;
    const max = pileMaxX - S / 2;
    const others = this.pile.filter((block) => block !== ignore);
    const free = (candidate: number) => others.every((block) => Math.abs(block.x - candidate) >= S + 6);
    const start = clamp(x, min, max);
    for (let distance = 0; distance <= max - min; distance += 4) {
      if (start - distance >= min && free(start - distance)) return start - distance;
      if (start + distance <= max && free(start + distance)) return start + distance;
    }
    return start;
  }

  private spawnPile(round: Round, onLanded: () => void): void {
    const { S, pileMinX, pileMaxX, groundY } = this.L;
    const count = round.blocks.length;
    // Centres evenly spread from the left edge of the pile area to the right edge.
    const gap = (pileMaxX - pileMinX - S) / Math.max(1, count - 1);
    const random = Math.random;
    let landed = 0;
    round.blocks.forEach((letter, index) => {
      // A little untidy, but blocks never touch: the jitter is capped by the free space.
      const jitter = Math.max(0, Math.min(gap * 0.15, (gap - S - 8) / 2));
      const x = pileMinX + S / 2 + gap * index + (random() * 2 - 1) * jitter;
      const color = BLOCK_COLORS[Math.floor(random() * BLOCK_COLORS.length)];
      const block = this.makeBlock(letter, color, x, -S);
      const rest = groundY - S / 2;
      block.rotation = (random() - 0.5) * 0.12;
      this.syncBlock(block);
      this.tweens.add({
        targets: block,
        y: rest,
        duration: 520,
        delay: 90 * index,
        ease: 'Bounce.easeOut',
        onUpdate: () => this.syncBlock(block),
        onComplete: () => {
          block.state = 'pile';
          this.pile.push(block);
          landed += 1;
          if (landed === count) onLanded();
        },
      });
    });
  }

  private clearPile(): void {
    const leaving = [...this.pile, ...this.falling, ...(this.held ? [this.held] : [])];
    this.pile = [];
    this.falling = [];
    this.held = null;
    leaving.forEach((block) => {
      block.state = 'busy';
      this.tweens.killTweensOf(block);
      this.tweens.add({
        targets: block.container,
        alpha: 0,
        scale: 0.5,
        duration: 260,
        ease: 'Quad.easeIn',
        onComplete: () => block.container.destroy(),
      });
    });
  }

  // ---------------------------------------------------------------- building geometry

  private slotPos(slot: number) {
    const { S, buildingLeft, groundY } = this.L;
    const row = Math.floor(slot / BUILDING_COLUMNS);
    const column = slot % BUILDING_COLUMNS;
    return { x: buildingLeft + column * S + S / 2, y: groundY - row * S - S / 2 };
  }

  private columnHeight(column: number): number {
    return this.placed.filter((block) => block.slot % BUILDING_COLUMNS === column).length;
  }

  /** Highest point (smallest y) of the pile, the building and the ground under [x1, x2]. */
  private surfaceTop(x1: number, x2: number, ignore: Block | null = null): number {
    const { S, groundY, buildingLeft } = this.L;
    let top = groundY;
    for (const block of this.pile) {
      if (block === ignore || block.state !== 'pile') continue;
      if (x2 > block.x - S / 2 && x1 < block.x + S / 2) top = Math.min(top, block.y - S / 2);
    }
    for (let column = 0; column < BUILDING_COLUMNS; column += 1) {
      const left = buildingLeft + column * S;
      if (x2 > left && x1 < left + S) top = Math.min(top, groundY - this.columnHeight(column) * S);
    }
    if (this.roof) top = Math.min(top, this.roof.y - 70);
    return top;
  }

  private buildingTop(): number {
    const { groundY, S } = this.L;
    let height = 0;
    for (let column = 0; column < BUILDING_COLUMNS; column += 1) height = Math.max(height, this.columnHeight(column));
    return groundY - height * S;
  }

  /** Rope length that lifts a carried block clear of the pile and the building. */
  private clearRope(): number {
    const { S, jibY } = this.L;
    const obstacles = Math.min(this.buildingTop(), this.L.groundY - S);
    const hookY = obstacles - 26 - LOAD_OFFSET - S;
    return Math.max(ROPE_MIN, hookY - jibY - 8);
  }

  // ---------------------------------------------------------------- input

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    const { signCX, signTop, signW, signH } = this.L;
    const x = pointer.worldX;
    const y = pointer.worldY;
    if (Math.abs(x - signCX) < signW / 2 && y > signTop && y < signTop + signH) {
      this.sayAgain();
      this.tweens.add({ targets: this.sign, scale: 1.04, duration: 90, yoyo: true });
      return;
    }
    if (this.locked) return;
    this.firstTouch();
    this.dragging = true;
    this.pending = null;
    if (this.hookMode !== 'auto') this.hookMode = 'free';
    this.aimAt(x, y);
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (!this.dragging || this.locked) return;
    this.aimAt(pointer.worldX, pointer.worldY);
  }

  private onPointerUp(): void {
    if (!this.dragging) return;
    this.dragging = false;
    if (this.locked) return;
    this.request(this.held ? 'drop' : 'lower');
  }

  private request(action: 'lower' | 'drop'): void {
    this.pending = action;
    this.pendingSince = this.time.now;
  }

  /** The finger holds the hook (empty) or the carried block (loaded). */
  private aimAt(x: number, y: number): void {
    const { L } = this;
    this.targetX = clamp(x, L.trolleyMinX, L.trolleyMaxX);
    const below = this.held ? LOAD_OFFSET + L.S / 2 : HOOK_TIP / 2;
    this.ropeTarget = clamp(y - below - L.jibY - 8, ROPE_MIN, L.groundY - L.jibY - 8 - HOOK_TIP);
  }

  private firstTouch(): void {
    if (this.touched) return;
    this.touched = true;
    this.hintVisible = false;
    this.bridge.onFirstTouch();
  }

  /** Keyboard play: arrows move the hook, Space or Enter grabs and drops. */
  setKey(key: 'left' | 'right' | 'up' | 'down', pressed: boolean): void {
    this.keys[key] = pressed;
    if (pressed) this.firstTouch();
  }

  act(): void {
    if (this.locked || this.hookMode === 'lowering' || this.hookMode === 'placing' || this.hookMode === 'auto') return;
    this.firstTouch();
    this.request(this.held ? 'drop' : 'lower');
  }

  sayAgain(): void {
    const round = this.rounds[this.roundIndex];
    if (round) this.bridge.speak(round.say);
  }

  setHint(visible: boolean): void {
    this.hintVisible = visible && !this.touched;
  }

  // ---------------------------------------------------------------- game flow

  startBuilding(buildingIndex: number, rounds: Round[], finished: boolean[]): void {
    this.generation += 1;
    this.buildingIndex = buildingIndex;
    this.rounds = rounds;
    this.roundIndex = 0;
    this.locked = true;
    this.pending = null;
    this.dragging = false;
    this.autoDone = null;
    this.hookMode = 'free';
    this.clearPile();
    this.placed.forEach((block) => block.container.destroy());
    this.placed = [];
    this.roof?.destroy();
    this.roof = null;
    this.buildingLayer.setPosition(0, 0);
    this.drawSkyline(finished);
    this.targetX = (this.L.pileMinX + this.L.pileMaxX) / 2;
    this.ropeTarget = this.clearRope();
    this.later(350, () => this.startRound());
  }

  /** delayedCall that is ignored once a different building has started. */
  private later(ms: number, callback: () => void): void {
    const generation = this.generation;
    this.time.delayedCall(ms, () => {
      if (generation === this.generation) callback();
    });
  }

  private startRound(): void {
    const round = this.rounds[this.roundIndex];
    this.showOnSign(this.cardContent(round.card));
    this.spawnPile(round, () => {
      this.locked = false;
      this.bridge.speak(round.say);
      this.bridge.onRoundStart(round, this.roundIndex, this.rounds.length);
    });
  }

  private landOnBuilding(block: Block): void {
    const round = this.rounds[this.roundIndex];
    // While the last answer is being celebrated, a stray block just slides off.
    if (!this.locked) {
      const correct = block.letter === round.answer;
      this.bridge.onAttempt(correct);
      if (correct) {
        this.placeBlock(block, round);
        return;
      }
      // Wrong letter: the building shakes the block off and it tumbles back to the pile.
      this.shakeBuilding();
      this.shakeSign();
    }
    block.state = 'busy';
    const targetX = this.freePileX(this.L.pileMaxX);
    this.pile.push(block);
    block.x = clamp(block.x, 0, this.L.W);
    const fromX = block.x;
    const fromY = block.y;
    const restY = this.L.groundY - this.L.S / 2;
    const peak = Math.min(fromY, restY) - 90;
    const state = { t: 0 };
    this.tweens.add({
      targets: state,
      t: 1,
      duration: 720,
      ease: 'Linear',
      onUpdate: () => {
        const t = state.t;
        block.x = fromX + (targetX - fromX) * t;
        // Parabola through the peak.
        const a = (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * peak + t * t * restY;
        block.y = a;
        block.rotation = -t * Math.PI * 2;
        this.syncBlock(block);
      },
      onComplete: () => {
        block.rotation = (Math.random() - 0.5) * 0.1;
        block.x = this.freePileX(block.x, block);
        this.syncBlock(block);
        block.state = 'pile';
      },
    });
  }

  private placeBlock(block: Block, round: Round): void {
    const { S } = this.L;
    this.locked = true;
    this.pending = null;
    block.state = 'placed';
    block.slot = this.placed.length;
    const slot = this.slotPos(block.slot);
    const offset = Math.abs(block.x - slot.x) / S;
    const wobble = clamp(offset * 0.22 + Math.abs(block.vx) / 2600 + 0.04, 0.04, 0.24) * (block.x < slot.x ? -1 : 1);
    this.placed.push(block);
    this.buildingLayer.add(block.container);
    block.container.setDepth(0);
    this.tweens.add({
      targets: block,
      x: slot.x,
      y: slot.y,
      duration: 200,
      ease: 'Quad.easeOut',
      onUpdate: () => this.syncBlock(block),
      onComplete: () => {
        this.sparks.explode(16, slot.x, slot.y - S / 2);
        const state = { t: 0 };
        this.tweens.add({
          targets: state,
          t: 1,
          duration: 700,
          onUpdate: () => {
            block.rotation = wobble * Math.exp(-5 * state.t) * Math.cos(state.t * 22);
            this.syncBlock(block);
          },
          onComplete: () => {
            block.rotation = 0;
            this.syncBlock(block);
          },
        });
      },
    });
    this.ghostGfx.clear();
    this.showOnSign(this.successContent(round));
    this.bridge.speak(round.praise);
    this.later(380, () => this.clearPile());

    const next = this.rounds[this.roundIndex + 1];
    const stageDone = !next || next.stage !== round.stage;
    if (stageDone) this.later(520, () => this.glowStage(round.stage));
    if (!next) {
      this.later(1500, () => void this.finishBuilding());
      return;
    }
    this.later(stageDone ? 2300 : 1750, () => {
      this.roundIndex += 1;
      this.ropeTarget = Math.min(this.ropeTarget, this.clearRope());
      this.startRound();
    });
  }

  /** Every finished floor flashes, bottom to top. */
  private glowStage(stage: number): void {
    const blocks = this.placed.filter((block) => this.rounds[block.slot]?.stage === stage);
    blocks.forEach((block, index) => {
      const flash = this.add.graphics();
      flash.fillStyle(0xfff3b0, 1);
      flash.fillRoundedRect(-this.L.S / 2, -this.L.S / 2, this.L.S, this.L.S, 9);
      flash.setAlpha(0);
      block.container.add(flash);
      this.tweens.add({
        targets: flash,
        alpha: 0.8,
        duration: 180,
        delay: index * 70,
        yoyo: true,
        onComplete: () => flash.destroy(),
      });
      this.tweens.add({
        targets: block.container,
        scale: 1.08,
        duration: 180,
        delay: index * 70,
        yoyo: true,
      });
    });
  }

  /** A rocket rises from the roof and bursts with a flash. */
  private firework(x: number, y: number, fromY: number): void {
    const rocket = this.add.graphics().setDepth(99);
    rocket.fillStyle(0xfff3b0, 1);
    rocket.fillCircle(0, 0, 4);
    rocket.fillStyle(0xffb703, 0.6);
    rocket.fillCircle(0, 7, 3);
    rocket.setPosition(x + (Math.random() - 0.5) * 40, fromY);
    this.tweens.add({
      targets: rocket,
      x,
      y,
      duration: 480,
      ease: 'Quad.easeOut',
      onComplete: () => {
        rocket.destroy();
        const flash = this.add.graphics().setDepth(99);
        flash.fillStyle(0xffffff, 0.9);
        flash.fillCircle(0, 0, 26);
        flash.setPosition(x, y).setScale(0.3);
        this.tweens.add({ targets: flash, scale: 1.7, alpha: 0, duration: 380, onComplete: () => flash.destroy() });
        this.sparks.explode(64, x, y);
      },
    });
  }

  private shakeBuilding(): void {
    this.tweens.killTweensOf(this.buildingLayer);
    this.buildingLayer.x = 0;
    this.tweens.add({
      targets: this.buildingLayer,
      x: { from: -6, to: 6 },
      duration: 60,
      yoyo: true,
      repeat: 3,
      onComplete: () => this.buildingLayer.setX(0),
    });
  }

  /** Moves the hook on its own (used for the celebration); resolves when it arrives. */
  private autoMove(x: number, rope: number): Promise<void> {
    this.hookMode = 'auto';
    this.targetX = x;
    this.ropeTarget = rope;
    this.autoStartedAt = this.time.now;
    return new Promise((resolve) => {
      this.autoDone = resolve;
    });
  }

  private async finishBuilding(): Promise<void> {
    const generation = this.generation;
    const { S, buildingLeft } = this.L;
    const width = BUILDING_COLUMNS * S;
    const centerX = buildingLeft + width / 2;
    this.locked = true;
    this.ghostGfx.clear();
    this.showOnSign(this.buildingDoneContent());

    // The crane moves aside to watch while the roof goes up.
    void this.autoMove(centerX - width * 0.9, ROPE_MIN + 20);
    await new Promise<void>((resolve) => this.later(250, resolve));
    if (generation !== this.generation) return;

    const top = this.buildingTop();
    const roof = this.add.container(centerX, top);
    const g = this.add.graphics();
    drawRoof(g, 0, 0, width, BUILDINGS[this.buildingIndex].roof, 1);
    roof.add(g);
    roof.setScale(1, 0);
    this.buildingLayer.add(roof);
    this.roof = roof;
    this.tweens.add({ targets: roof, scaleY: 1, duration: 520, ease: 'Back.easeOut' });
    this.sparks.explode(24, centerX, top - 20);

    // Every block turns into a lit window, floor by floor.
    const body = BUILDINGS[this.buildingIndex].color;
    this.placed.forEach((block) => {
      const row = Math.floor(block.slot / BUILDING_COLUMNS);
      this.tweens.add({
        targets: block.container,
        scaleX: 0,
        duration: 140,
        delay: 500 + row * 120 + (block.slot % BUILDING_COLUMNS) * 40,
        yoyo: true,
        onYoyo: () => {
          drawWindowFace(block.face, S, body);
          block.label.setVisible(false);
        },
      });
    });

    // Fireworks over the new building.
    const bursts = [
      { x: centerX - width * 0.7, y: top - 120 },
      { x: centerX + width * 0.6, y: top - 160 },
      { x: centerX, y: top - 210 },
      { x: centerX - width * 0.2, y: top - 150 },
    ];
    bursts.forEach((burst, index) => {
      this.later(900 + index * 420, () => this.firework(burst.x, Math.max(70, burst.y), top));
    });
    this.later(3200, () => this.bridge.onBuildingDone());
  }

  // ---------------------------------------------------------------- physics

  private hookPos() {
    return {
      x: this.trolleyX + this.rope * Math.sin(this.theta),
      y: this.L.jibY + 8 + this.rope * Math.cos(this.theta),
    };
  }

  update(time: number, deltaMs: number): void {
    const total = Math.min(deltaMs / 1000, 0.05);
    const steps = Math.ceil(total / (1 / 120));
    for (let step = 0; step < steps; step += 1) this.step(total / steps);
    this.drawHook(time);
    this.drawGhost(time);
  }

  private step(dt: number): void {
    const { L } = this;

    if (!this.locked && (this.keys.left || this.keys.right)) {
      this.targetX = clamp(this.targetX + (this.keys.right ? 1 : -1) * 460 * dt, L.trolleyMinX, L.trolleyMaxX);
      if (this.hookMode !== 'free') this.hookMode = 'free';
    }
    if (!this.locked && (this.keys.up || this.keys.down)) {
      this.ropeTarget = clamp(this.ropeTarget + (this.keys.down ? 1 : -1) * 340 * dt, ROPE_MIN, L.groundY - L.jibY);
    }

    // Trolley: a spring toward the target with speed and force limits, tuned so a long
    // fast move sways the load about 18° and a short one only a few degrees.
    const k = 45;
    const ax = clamp(k * (this.targetX - this.trolleyX) - 2 * Math.sqrt(k) * this.trolleyV, -2000, 2000);
    this.trolleyA = ax;
    this.trolleyV = clamp(this.trolleyV + ax * dt, -900, 900);
    this.trolleyX += this.trolleyV * dt;
    if (this.trolleyX < L.trolleyMinX || this.trolleyX > L.trolleyMaxX) {
      this.trolleyX = clamp(this.trolleyX, L.trolleyMinX, L.trolleyMaxX);
      this.trolleyV = 0;
    }

    // Rope.
    if (this.hookMode === 'lowering' || this.hookMode === 'placing') this.ropeTarget = L.groundY;
    if (this.hookMode === 'lifting') this.ropeTarget = this.clearRope();
    const ropeSpeed =
      this.hookMode === 'lowering' ? 620 : this.hookMode === 'placing' ? 520 : this.hookMode === 'lifting' ? 700 : 950;
    this.rope += clamp(this.ropeTarget - this.rope, -ropeSpeed * dt, ropeSpeed * dt);
    this.rope = Math.max(ROPE_MIN, this.rope);

    // Pendulum: gravity pulls it back, trolley acceleration pushes the other way (scaled
    // down so a quick move sways the load without flinging it). While lowering, the
    // operator steadies the hook.
    const steadying =
      this.hookMode === 'lowering' || this.hookMode === 'placing' || (this.pending !== null && !this.dragging);
    const damping = steadying ? 6 : this.held ? 1.8 : 2.2;
    const alpha =
      (-1700 * Math.sin(this.theta) - SWING_COUPLING * ax * Math.cos(this.theta)) / (this.rope + 40) -
      damping * this.omega;
    this.omega += alpha * dt;
    this.theta = clamp(this.theta + this.omega * dt, -0.6, 0.6);

    // Nothing passes through the pile or the building: the rope shortens instead.
    const hook = this.hookPos();
    let maxHookY: number;
    if (this.held) {
      const cx = hook.x + Math.sin(this.theta) * (LOAD_OFFSET + L.S / 2);
      maxHookY = this.surfaceTop(cx - L.S / 2 + 2, cx + L.S / 2 - 2) - 2 - LOAD_OFFSET - L.S;
    } else {
      maxHookY = this.surfaceTop(hook.x - 8, hook.x + 8) - HOOK_TIP;
    }
    if (hook.y > maxHookY) {
      this.rope = Math.max(ROPE_MIN, (maxHookY - L.jibY - 8) / Math.cos(this.theta));
      if (this.hookMode === 'lowering') this.touchDown();
      // The carried block is just above whatever is below it: unhook it there.
      if (this.hookMode === 'placing') this.release();
    } else if (this.hookMode === 'lowering' && hook.y >= L.groundY - HOOK_TIP - 1) {
      this.touchDown();
    }

    // Waiting for the trolley to arrive, and for the swing to calm down, before lowering
    // (grabbing should never fail because of the swing) or dropping (a small sway is left,
    // so a hurried drop still lands a little off and wobbles).
    const arrived = Math.abs(this.trolleyX - this.targetX) < 5 && Math.abs(this.trolleyV) < 90;
    const waited = this.time.now - this.pendingSince;
    const steady =
      this.pending === 'lower'
        ? Math.abs(this.theta) < 0.06 || waited > 1500
        : Math.abs(this.theta) < 0.12 || waited > 900;
    if (this.pending && arrived && steady && !this.dragging) {
      if (this.pending === 'lower' && !this.held) this.hookMode = 'lowering';
      if (this.pending === 'drop' && this.held && this.held.grab >= 1) this.hookMode = 'placing';
      if (this.pending === 'lower' || this.hookMode === 'placing' || !this.held) this.pending = null;
    }
    if (this.hookMode === 'lifting' && Math.abs(this.rope - this.ropeTarget) < 2) this.hookMode = 'free';
    if (this.hookMode === 'auto' && this.autoDone) {
      const settled = arrived && Math.abs(this.rope - this.ropeTarget) < 3 && Math.abs(this.theta) < 0.04;
      if (settled || this.time.now - this.autoStartedAt > 3500) {
        const done = this.autoDone;
        this.autoDone = null;
        this.hookMode = 'free';
        done();
      }
    }

    this.updateHeld(dt);
    this.updateFalling(dt);
  }

  /** The hook reached something while lowering: grab a block under it, or come back up. */
  private touchDown(): void {
    const { S } = this.L;
    const hook = this.hookPos();
    // Generous: a block counts as "under the hook" up to a few pixels past its edge.
    const target = this.pile
      .filter((block) => block.state === 'pile' && Math.abs(block.x - hook.x) < S / 2 + 10)
      .sort((a, b) => a.y - b.y)[0];
    if (target && hook.y + HOOK_TIP >= target.y - S / 2 - 6) {
      this.pile = this.pile.filter((block) => block !== target);
      target.state = 'held';
      target.grab = 0;
      target.grabFromX = target.x;
      target.grabFromY = target.y;
      target.grabFromRotation = target.rotation;
      target.container.setDepth(74);
      this.held = target;
    }
    this.hookMode = 'lifting';
  }

  private updateHeld(dt: number): void {
    const block = this.held;
    if (!block) return;
    const { S } = this.L;
    block.grab = Math.min(1, block.grab + dt / 0.18);
    const hook = this.hookPos();
    const hangX = hook.x + Math.sin(this.theta) * (LOAD_OFFSET + S / 2);
    const hangY = hook.y + Math.cos(this.theta) * (LOAD_OFFSET + S / 2);
    const t = Phaser.Math.Easing.Cubic.Out(block.grab);
    block.x = block.grabFromX + (hangX - block.grabFromX) * t;
    block.y = block.grabFromY + (hangY - block.grabFromY) * t;
    block.rotation = block.grabFromRotation + (-this.theta - block.grabFromRotation) * t;
    this.syncBlock(block);
  }

  private release(): void {
    const block = this.held;
    if (!block) return;
    this.held = null;
    this.pending = null;
    const ropeSwing = this.rope * this.omega;
    block.vx = this.trolleyV + ropeSwing * Math.cos(this.theta);
    block.vy = Math.max(0, -ropeSwing * Math.sin(this.theta));
    block.spin = -this.omega * 0.6;
    block.state = 'falling';
    block.container.setDepth(65);
    this.falling.push(block);
    // The empty hook goes back up to a safe height.
    this.hookMode = 'lifting';
    this.omega *= 0.5;
  }

  private updateFalling(dt: number): void {
    const { S, W, buildingLeft, groundY } = this.L;
    const buildingRight = buildingLeft + BUILDING_COLUMNS * S;
    for (const block of [...this.falling]) {
      block.vy += GRAVITY * dt;
      block.vx *= 1 - 0.6 * dt;
      block.x += block.vx * dt;
      block.y += block.vy * dt;
      block.rotation += block.spin * dt;
      if (block.x < S / 2 || block.x > W - S / 2) {
        block.x = clamp(block.x, S / 2, W - S / 2);
        block.vx = -block.vx * 0.3;
      }
      const bottom = block.y + S / 2;
      const overBuilding = block.x > buildingLeft - S * 0.35 && block.x < buildingRight + S * 0.35;
      if (overBuilding) {
        const column = clamp(Math.floor((block.x - buildingLeft) / S), 0, BUILDING_COLUMNS - 1);
        const landY = groundY - this.columnHeight(column) * S;
        if (bottom >= landY) {
          this.falling = this.falling.filter((item) => item !== block);
          block.y = landY - S / 2;
          this.syncBlock(block);
          this.landOnBuilding(block);
          continue;
        }
      } else {
        const landY = this.surfaceTop(block.x - S / 2 + 4, block.x + S / 2 - 4);
        if (bottom >= landY) {
          this.falling = this.falling.filter((item) => item !== block);
          this.settleOnGround(block);
          continue;
        }
      }
      this.syncBlock(block);
    }
  }

  private settleOnGround(block: Block): void {
    const { S, groundY } = this.L;
    block.state = 'busy';
    const x = this.freePileX(block.x, block);
    this.pile.push(block);
    block.container.setDepth(50);
    this.tweens.add({
      targets: block,
      x,
      y: groundY - S / 2,
      rotation: (Math.random() - 0.5) * 0.1,
      duration: 260,
      ease: 'Bounce.easeOut',
      onUpdate: () => this.syncBlock(block),
      onComplete: () => {
        block.state = 'pile';
      },
    });
  }

  /** Dashed outline where the next block goes; brighter while carrying one. */
  private drawGhost(time: number): void {
    const g = this.ghostGfx;
    g.clear();
    if (this.locked || this.placed.length >= BLOCKS_PER_BUILDING) return;
    const { S } = this.L;
    const slot = this.slotPos(this.placed.length);
    const pulse = 0.5 + 0.5 * Math.sin(time / 260);
    const alpha = this.held ? 0.65 + 0.35 * pulse : 0.4 + 0.25 * pulse;
    g.fillStyle(0xfff1dc, alpha * 0.55);
    g.fillRoundedRect(slot.x - S / 2 + 3, slot.y - S / 2 + 3, S - 6, S - 6, 8);
    g.lineStyle(4, BLANK, alpha);
    const x1 = slot.x - S / 2 + 3;
    const y1 = slot.y - S / 2 + 3;
    const size = S - 6;
    const dash = 8;
    for (let d = 0; d < size; d += dash * 2) {
      const e = Math.min(size, d + dash);
      g.lineBetween(x1 + d, y1, x1 + e, y1);
      g.lineBetween(x1 + d, y1 + size, x1 + e, y1 + size);
      g.lineBetween(x1, y1 + d, x1, y1 + e);
      g.lineBetween(x1 + size, y1 + d, x1 + size, y1 + e);
    }
  }
}

// ---------------------------------------------------------------- shared drawing helpers

function drawBlockFace(g: Phaser.GameObjects.Graphics, S: number, color: number): void {
  g.clear();
  const half = S / 2;
  g.fillStyle(shade(color, -0.45), 1);
  g.fillRoundedRect(-half, -half, S, S, 9);
  g.fillStyle(color, 1);
  g.fillRoundedRect(-half + 2, -half + 2, S - 4, S - 7, 8);
  g.fillStyle(shade(color, 0.28), 1);
  g.fillRoundedRect(-half + 6, -half + 5, S - 12, 6, 3);
  g.fillStyle(shade(color, -0.18), 1);
  g.fillRect(-half + 6, half - 12, S - 12, 3);
}

function drawWindowFace(g: Phaser.GameObjects.Graphics, S: number, body: number): void {
  g.clear();
  const half = S / 2;
  g.fillStyle(body, 1);
  g.fillRect(-half, -half, S, S);
  g.fillStyle(shade(body, -0.25), 1);
  g.fillRect(-half, half - 4, S, 4);
  g.fillStyle(0xffe49a, 1);
  g.fillRoundedRect(-half + 11, -half + 10, S - 22, S - 22, 3);
  g.fillStyle(0xfff6cf, 1);
  g.fillRect(-half + 13, -half + 12, (S - 26) / 2, 6);
  g.lineStyle(3, shade(body, -0.35), 1);
  g.lineBetween(0, -half + 10, 0, half - 12);
  g.lineBetween(-half + 11, 0, half - 11, 0);
}

/** Roof drawn with its bottom centre at (cx, bottomY); k scales it for the skyline. */
function drawRoof(
  g: Phaser.GameObjects.Graphics,
  cx: number,
  bottomY: number,
  width: number,
  style: RoofStyle,
  k: number,
): void {
  const w = width;
  const y = (value: number) => bottomY - value * k;
  if (style === 'thai') {
    const red = 0xc8323c;
    const gold = 0xf2c14e;
    g.fillStyle(gold, 1);
    g.fillRect(cx - w / 2 - 6 * k, y(7), w + 12 * k, 7 * k);
    g.fillStyle(red, 1);
    g.fillPoints(
      [
        { x: cx - w / 2 - 10 * k, y: y(7) },
        { x: cx + w / 2 + 10 * k, y: y(7) },
        { x: cx + w * 0.26, y: y(36) },
        { x: cx - w * 0.26, y: y(36) },
      ],
      true,
    );
    g.fillStyle(0xa8222c, 1);
    g.fillPoints(
      [
        { x: cx - w * 0.34, y: y(36) },
        { x: cx + w * 0.34, y: y(36) },
        { x: cx + w * 0.1, y: y(58) },
        { x: cx - w * 0.1, y: y(58) },
      ],
      true,
    );
    g.fillStyle(gold, 1);
    g.fillTriangle(cx - 6 * k, y(58), cx + 6 * k, y(58), cx, y(78));
    // Gold horns (chofa) at the eaves.
    [-1, 1].forEach((side) => {
      g.fillTriangle(
        cx + side * (w / 2 + 10 * k), y(7),
        cx + side * (w / 2 + 2 * k), y(7),
        cx + side * (w / 2 + 16 * k), y(20),
      );
      g.fillTriangle(
        cx + side * w * 0.34, y(36),
        cx + side * w * 0.28, y(36),
        cx + side * w * 0.4, y(46),
      );
    });
    g.lineStyle(2 * k, gold, 1);
    g.lineBetween(cx - w * 0.26, y(36), cx + w * 0.26, y(36));
    return;
  }
  if (style === 'spire') {
    g.fillStyle(0x2d3e57, 1);
    g.fillRect(cx - w / 2 - 4 * k, y(9), w + 8 * k, 9 * k);
    g.fillStyle(0x3d5a80, 1);
    g.fillRect(cx - w * 0.22, y(34), w * 0.44, 25 * k);
    g.fillStyle(0xcfd8e3, 1);
    g.fillTriangle(cx - w * 0.08, y(34), cx + w * 0.08, y(34), cx, y(76));
    g.fillStyle(0xff4d4d, 1);
    g.fillCircle(cx, y(78), 4 * k);
    return;
  }
  if (style === 'dome') {
    g.fillStyle(0x6b4fa0, 1);
    g.fillRect(cx - w / 2 - 4 * k, y(8), w + 8 * k, 8 * k);
    g.fillStyle(0xe7dcc8, 1);
    g.fillRect(cx - w * 0.33, y(22), w * 0.66, 14 * k);
    g.fillStyle(0xf2c14e, 1);
    g.beginPath();
    g.slice(cx, y(22), w * 0.3, Math.PI, 0, false);
    g.fillPath();
    g.fillStyle(0xffe08a, 1);
    g.fillEllipse(cx - w * 0.1, y(22) - w * 0.17, w * 0.08, w * 0.12);
    g.fillStyle(0xf2c14e, 1);
    g.fillRect(cx - 1.5 * k, y(22) - w * 0.3 - 16 * k, 3 * k, 16 * k);
    g.fillCircle(cx, y(22) - w * 0.3 - 18 * k, 4 * k);
    return;
  }
  if (style === 'garden') {
    g.fillStyle(0x56616e, 1);
    g.fillRect(cx - w / 2 - 4 * k, y(10), w + 8 * k, 10 * k);
    g.fillStyle(0x7a5230, 1);
    [-0.3, 0.05, 0.32].forEach((offset) => g.fillRect(cx + w * offset - 2 * k, y(32), 4 * k, 22 * k));
    g.fillStyle(0x2f9e5b, 1);
    g.fillCircle(cx - w * 0.3, y(38), 15 * k);
    g.fillCircle(cx + w * 0.05, y(44), 19 * k);
    g.fillCircle(cx + w * 0.32, y(36), 13 * k);
    g.fillStyle(0x3fbf6f, 1);
    g.fillCircle(cx - w * 0.33, y(42), 7 * k);
    g.fillCircle(cx + w * 0.01, y(50), 9 * k);
    g.fillStyle(0xff7eb6, 1);
    [-0.42, -0.14, 0.2, 0.44].forEach((offset) => g.fillCircle(cx + w * offset, y(13), 3.5 * k));
    return;
  }
  // Helipad with an antenna.
  g.fillStyle(0x3b4250, 1);
  g.fillRect(cx - w / 2 - 6 * k, y(10), w + 12 * k, 10 * k);
  g.fillStyle(0x4b5361, 1);
  g.fillEllipse(cx - w * 0.12, y(15), w * 0.6, 12 * k);
  g.lineStyle(2.5 * k, 0xffd23f, 1);
  g.strokeEllipse(cx - w * 0.12, y(15), w * 0.52, 9 * k);
  g.lineStyle(3 * k, 0xb8c0cc, 1);
  g.lineBetween(cx + w * 0.34, y(10), cx + w * 0.34, y(62));
  g.lineBetween(cx + w * 0.34, y(40), cx + w * 0.42, y(40));
  g.lineBetween(cx + w * 0.34, y(50), cx + w * 0.4, y(50));
  g.fillStyle(0xff4d4d, 1);
  g.fillCircle(cx + w * 0.34, y(64), 4 * k);
}
