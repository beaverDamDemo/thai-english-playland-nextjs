// Letter Crane: a tower crane drawn entirely in code. Every visit builds a surprise
// (a tuk-tuk, a dragon, a rocket, ...) out of five shaped pieces, each with a letter on it.
// The player drags the hook over a piece, lets go to grab it, carries it to the blueprint
// and lets go to drop it. The rope swings like a pendulum, so moving fast makes the load
// sway. When the last piece is in, the build comes alive. All game rules live here; React
// only shows the page around it.
import * as Phaser from 'phaser';
import { BUILD_ART, Pen, shade, type BuildArt, type EndingKind, type FxKind } from './buildArt';
import { buildInfo, type BuildId } from './builds';
import { GROUPS, letterInfo, type Card, type Round } from './letters';
import { THEMES, paintTheme, type Theme, type ThemeId } from './themes';

export type CraneMode = 'landscape' | 'portrait';

export type CraneBridge = {
  /** CSS font family for letters (the page's rounded Fredoka font). */
  fontFamily: string;
  onReady: () => void;
  onRoundStart: (round: Round, index: number, total: number) => void;
  /** A piece landed on the blueprint: right or wrong letter. */
  onAttempt: (correct: boolean) => void;
  /** A right piece went into the build; placed of total are in. */
  onPiecePlaced: (placed: number, total: number) => void;
  /** First time the player touches the crane in this visit. */
  onFirstTouch: () => void;
  /** The build's show is over. */
  onBuildDone: () => void;
  speak: (texts: string[]) => void;
};

type Layout = {
  W: number;
  H: number;
  /** Size of a piece's box in the pile and on the hook. */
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
  /** Where the build stands (bottom centre) and how big build space is drawn. */
  buildCX: number;
  buildScale: number;
  boardLeft: number;
  boardRight: number;
};

const LAYOUTS: Record<CraneMode, Layout> = {
  landscape: {
    W: 1000,
    H: 700,
    S: 100,
    groundY: 650,
    jibY: 186,
    mastX: 72,
    trolleyMinX: 128,
    trolleyMaxX: 966,
    signCX: 440,
    signTop: 16,
    signW: 400,
    signH: 136,
    pileMinX: 124,
    pileMaxX: 584,
    buildCX: 795,
    buildScale: 1,
    boardLeft: 625,
    boardRight: 965,
  },
  portrait: {
    W: 700,
    H: 900,
    S: 80,
    groundY: 850,
    jibY: 240,
    mastX: 40,
    trolleyMinX: 84,
    trolleyMaxX: 676,
    signCX: 370,
    signTop: 22,
    signW: 420,
    signH: 178,
    pileMinX: 60,
    pileMaxX: 404,
    buildCX: 556,
    buildScale: 0.82,
    boardLeft: 424,
    boardRight: 688,
  },
};

/** Build space is 260 units tall; the blueprint board is a little taller. */
const BUILD_HEIGHT = 260;
const BOARD_MARGIN = 14;

/** Hook drawing: block at the rope end, then the hook; a carried load hangs below it. */
const HOOK_TIP = 30;
const LOAD_OFFSET = 34;
const ROPE_MIN = 30;
const GRAVITY = 2100;
/** How strongly trolley acceleration swings the rope (1 = full pendulum physics). */
const SWING_COUPLING = 0.4;

const STICKER_COLORS = [0xef476f, 0xf78c3b, 0xe0a100, 0x1f9d7a, 0x2a8fd8, 0x9467dc];
const BLANK = 0xff8a1f;

type BlockState = 'pile' | 'held' | 'falling' | 'busy';

type Block = {
  letter: string;
  /** Which piece of the build this is shaped like. */
  piece: number;
  color: number;
  container: Phaser.GameObjects.Container;
  /** Scale of the piece drawing inside its box. */
  fit: number;
  /** Top of the drawing and half its width, in box coordinates (box centre = 0, 0). */
  artTop: number;
  artHalfW: number;
  /** Centre of the drawing in box coordinates (only y moves). */
  artCY: number;
  stickerY: number;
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
};

type Placed = {
  piece: number;
  container: Phaser.GameObjects.Container;
  sticker: Phaser.GameObjects.Container;
};

/** lowering: empty hook going down to grab; placing: setting a carried piece down. */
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
const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);
const hex = (color: number) => `#${color.toString(16).padStart(6, '0')}`;

type Pose = { x: number; y: number; rotation: number; alpha?: number };

const ENDING_MS: Record<EndingKind, number> = {
  drive: 2800,
  walk: 3400,
  stomp: 3600,
  sail: 3200,
  float: 3400,
  launch: 3200,
  takeoff: 3200,
  fly: 3200,
  rise: 3400,
  dance: 2800,
  glow: 3000,
  dive: 3000,
};

export class CraneScene extends Phaser.Scene {
  private readonly L: Layout;
  private readonly bridge: CraneBridge;
  private readonly zoomFactor: number;
  private readonly emojiFont: string;

  // Crane state. The angle is measured from straight down; positive swings right.
  private trolleyX = 0;
  private trolleyV = 0;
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
  private touched = false;
  private hintVisible = false;

  private groupIndex = 0;
  private buildId: BuildId = 'tuktuk';
  private art: BuildArt = BUILD_ART.tuktuk;
  private theme: Theme = THEMES.city;
  private rounds: Round[] = [];
  private roundIndex = 0;
  /** Pieces of the build not placed yet, and the one this round's right letter carries. */
  private remaining: number[] = [];
  private answerPiece = 0;
  private placed: Placed[] = [];
  private locked = true;
  /** Bumped on every new build, so callbacks from an older one do nothing. */
  private generation = 0;

  private backdrop!: Phaser.GameObjects.Container;
  private nightShade!: Phaser.GameObjects.Rectangle;
  private mastGfx!: Phaser.GameObjects.Graphics;
  private jibGfx!: Phaser.GameObjects.Graphics;
  private hookGfx!: Phaser.GameObjects.Graphics;
  private hintGfx!: Phaser.GameObjects.Graphics;
  private ghostGfx!: Phaser.GameObjects.Graphics;
  private board!: Phaser.GameObjects.Container;
  private buildLayer!: Phaser.GameObjects.Container;
  private mover: Phaser.GameObjects.Container | null = null;
  private order = new Map<Phaser.GameObjects.GameObject, number>();
  private sign!: Phaser.GameObjects.Container;
  private signBoard!: Phaser.GameObjects.Graphics;
  private signContent: Phaser.GameObjects.Container | null = null;
  private sparks!: Phaser.GameObjects.Particles.ParticleEmitter;
  private fxTimer: Phaser.Time.TimerEvent | null = null;
  private endingTween: Phaser.Tweens.Tween | null = null;
  private fxObjects: Phaser.GameObjects.GameObject[] = [];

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

  private get boardTop(): number {
    return this.L.groundY - BUILD_HEIGHT * this.L.buildScale - BOARD_MARGIN;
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

    this.backdrop = this.add.container(0, 0).setDepth(0);
    this.nightShade = this.add.rectangle(0, 0, L.W, L.H, 0x0b1033, 1).setOrigin(0).setDepth(30).setAlpha(0);
    this.board = this.add.container(L.buildCX, L.groundY).setDepth(38);
    this.buildLayer = this.add.container(L.buildCX, L.groundY).setDepth(40).setScale(L.buildScale);
    this.ghostGfx = this.add.graphics().setDepth(41);
    this.mastGfx = this.add.graphics().setDepth(45);
    this.hookGfx = this.add.graphics().setDepth(75);
    this.hintGfx = this.add.graphics().setDepth(76);
    this.jibGfx = this.add.graphics().setDepth(80);
    this.sign = this.add.container(L.signCX, L.signTop + L.signH / 2).setDepth(90);
    this.signBoard = this.add.graphics();
    this.sign.add(this.signBoard);

    // Saturated colours with normal blending: additive sparks vanish against a bright sky.
    this.sparks = this.add.particles(0, 0, 'crane-spark', {
      speed: { min: 110, max: 320 },
      lifespan: { min: 900, max: 1400 },
      scale: { start: 1.3, end: 0.2 },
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

  // ---------------------------------------------------------------- drawing: scenery and crane

  private paintBackdrop(themeId: ThemeId): void {
    this.tweens.killTweensOf(this.backdrop.list);
    this.backdrop.removeAll(true);
    paintTheme(this, this.backdrop, themeId, this.L);
    this.drawCrane();
  }

  private drawCrane(): void {
    const { mastX, jibY, groundY, W, signW, signH, signTop } = this.L;
    const { crane, craneDark } = this.theme;
    const half = 15;

    const g = this.mastGfx;
    g.clear();
    g.fillStyle(0x8d939c, 1);
    g.fillRect(mastX - 30, groundY - 12, 60, 18);
    g.fillStyle(0x767c85, 1);
    g.fillRect(mastX - 30, groundY - 12, 60, 4);
    g.lineStyle(5, craneDark, 1);
    g.lineBetween(mastX - half, groundY - 12, mastX - half, jibY);
    g.lineBetween(mastX + half, groundY - 12, mastX + half, jibY);
    g.lineStyle(4, crane, 1);
    g.lineBetween(mastX - half, groundY - 12, mastX - half, jibY);
    g.lineBetween(mastX + half, groundY - 12, mastX + half, jibY);
    g.lineStyle(2.5, crane, 1);
    const step = 30;
    for (let y = groundY - 12; y > jibY + 4; y -= step) {
      const next = Math.max(jibY + 4, y - step);
      g.lineBetween(mastX - half, y, mastX + half, next);
      g.lineBetween(mastX - half, next, mastX + half, next);
    }
    g.fillStyle(0xf2f2f2, 1);
    g.fillRoundedRect(mastX + half - 2, jibY + 2, 36, 32, 5);
    g.fillStyle(0x7fc8ff, 1);
    g.fillRoundedRect(mastX + half + 4, jibY + 8, 24, 14, 3);
    g.lineStyle(2, 0x5a5a5a, 1);
    g.strokeRoundedRect(mastX + half - 2, jibY + 2, 36, 32, 5);

    const j = this.jibGfx;
    j.clear();
    const top = jibY - 24;
    const left = Math.max(4, mastX - 70);
    const right = W - 10;
    j.fillStyle(0x8d939c, 1);
    j.fillRect(left, jibY - 2, Math.min(44, mastX - left - 18), 30);
    j.fillStyle(0x6c727a, 1);
    j.fillRect(left, jibY + 18, Math.min(44, mastX - left - 18), 10);
    j.lineStyle(6, craneDark, 1);
    j.lineBetween(left, top, right, top);
    j.lineBetween(left, jibY, right, jibY);
    j.lineStyle(4, crane, 1);
    j.lineBetween(left, top, right, top);
    j.lineBetween(left, jibY, right, jibY);
    j.lineStyle(2.5, crane, 1);
    for (let x = left, up = true; x < right; x += 26, up = !up) {
      const next = Math.min(right, x + 26);
      j.lineBetween(x, up ? jibY : top, next, up ? top : jibY);
    }
    j.fillStyle(crane, 1);
    j.fillRect(mastX - 17, top - 6, 34, jibY - top + 10);
    j.lineStyle(2, craneDark, 1);
    j.strokeRect(mastX - 17, top - 6, 34, jibY - top + 10);
    j.fillStyle(0xff4d4d, 1);
    j.fillCircle(right - 2, top - 2, 4);

    // The sign hangs above the jib on two posts.
    const b = this.signBoard;
    b.clear();
    b.fillStyle(craneDark, 1);
    const postHeight = jibY - 24 - (signTop + signH) + 6;
    b.fillRect(-signW * 0.3 - 4, signH / 2 - 4, 8, postHeight);
    b.fillRect(signW * 0.3 - 4, signH / 2 - 4, 8, postHeight);
    b.fillStyle(0x222222, 1);
    b.fillRoundedRect(-signW / 2, -signH / 2, signW, signH, 16);
    b.fillStyle(crane, 1);
    b.fillRoundedRect(-signW / 2 + 5, -signH / 2 + 5, signW - 10, signH - 10, 12);
    b.fillStyle(0xfffdf5, 1);
    b.fillRoundedRect(-signW / 2 + 13, -signH / 2 + 13, signW - 26, signH - 26, 9);
  }

  /** The blueprint: a blue sheet with the white outline of the mystery build. */
  private drawBoard(): void {
    const { L } = this;
    this.tweens.killTweensOf(this.board.list);
    this.board.removeAll(true);
    this.board.setScale(1).setAlpha(1);
    const width = L.boardRight - L.boardLeft;
    const height = L.groundY - this.boardTop;
    const g = this.add.graphics();
    g.fillStyle(0x0f3d75, 0.35);
    g.fillRoundedRect(-width / 2 + 4, -height + 6, width, height, 14);
    g.fillStyle(0x1f5fa8, 0.92);
    g.fillRoundedRect(-width / 2, -height, width, height, 14);
    g.lineStyle(1, 0xffffff, 0.14);
    for (let x = -width / 2 + 20; x < width / 2; x += 20) g.lineBetween(x, -height + 4, x, -4);
    for (let y = -20; y > -height; y -= 20) g.lineBetween(-width / 2 + 4, y, width / 2 - 4, y);
    g.lineStyle(3, 0xffffff, 0.55);
    g.strokeRoundedRect(-width / 2 + 6, -height + 6, width - 12, height - 12, 10);
    this.board.add(g);

    const ghost = this.add.graphics();
    const pen = new Pen(ghost, true);
    this.art.pieces.forEach((piece) => piece.draw(pen));
    ghost.setScale(L.buildScale);
    this.board.add(ghost);

    const question = this.text(0, -height / 2, '?', 120, '#ffffff', { stroke: '#0f3d75', strokeThickness: 8 });
    question.setAlpha(0.55);
    this.board.add(question);
    this.tweens.add({ targets: question, scale: 1.12, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.board.setData('question', question);
  }

  private drawHook(time: number): void {
    const { jibY } = this.L;
    const { crane } = this.theme;
    const g = this.hookGfx;
    g.clear();
    const { x: hx, y: hy } = this.hookPos();
    const sin = Math.sin(this.theta);
    const cos = Math.cos(this.theta);
    // Point in the hook's own frame (x right, y down the rope) to world space.
    const P = (px: number, py: number) => ({ x: hx + px * cos + py * sin, y: hy - px * sin + py * cos });

    g.fillStyle(0x4a4f57, 1);
    g.fillRoundedRect(this.trolleyX - 17, jibY - 5, 34, 13, 3);
    g.fillStyle(0x2c3036, 1);
    g.fillCircle(this.trolleyX - 10, jibY - 5, 4);
    g.fillCircle(this.trolleyX + 10, jibY - 5, 4);

    g.lineStyle(2, 0x2c3036, 1);
    const a = P(-4, 0);
    const b = P(4, 0);
    g.lineBetween(this.trolleyX - 4, jibY + 8, a.x, a.y);
    g.lineBetween(this.trolleyX + 4, jibY + 8, b.x, b.y);

    const corners = [P(-13, 0), P(13, 0), P(13, 17), P(-13, 17)];
    g.fillStyle(crane, 1);
    g.fillPoints(corners, true);
    g.lineStyle(3, 0x222222, 1);
    g.lineBetween(P(-8, 2).x, P(-8, 2).y, P(-2, 15).x, P(-2, 15).y);
    g.lineBetween(P(3, 2).x, P(3, 2).y, P(9, 15).x, P(9, 15).y);
    g.lineStyle(2, 0x222222, 1);
    g.strokePoints(corners, true);

    g.lineStyle(4, 0x3a3f47, 1);
    const shank = P(0, 17);
    const bend = P(0, 23);
    g.lineBetween(shank.x, shank.y, bend.x, bend.y);
    g.beginPath();
    for (let step = 0; step <= 12; step += 1) {
      const angle = Math.PI - (step / 12) * (Math.PI + 0.5);
      const point = P(5 + Math.cos(angle) * 5, 23 + Math.sin(angle) * 5);
      if (step === 0) g.moveTo(point.x, point.y);
      else g.lineTo(point.x, point.y);
    }
    g.strokePath();

    // Chains to the top of a carried piece.
    const held = this.held;
    if (held && held.grab > 0.5) {
      g.lineStyle(2, 0x3a3f47, 1);
      const ring = P(0, HOOK_TIP - 2);
      const spread = Math.max(6, Math.min(held.artHalfW - 6, this.L.S / 2 - 6));
      const depth = LOAD_OFFSET + this.L.S / 2 + held.artTop + 4;
      const leftCorner = P(-spread, depth);
      const rightCorner = P(spread, depth);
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

  /** The blueprint's edge glows while a piece is carried: "bring it here". */
  private drawGhost(time: number): void {
    const g = this.ghostGfx;
    g.clear();
    if (this.locked || !this.held) return;
    const { L } = this;
    const pulse = 0.5 + 0.5 * Math.sin(time / 220);
    g.lineStyle(6, BLANK, 0.45 + 0.45 * pulse);
    g.strokeRoundedRect(L.boardLeft - 4, this.boardTop - 4, L.boardRight - L.boardLeft + 8, L.groundY - this.boardTop + 8, 16);
  }

  // ---------------------------------------------------------------- the sign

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

  /** Two contents stacked, centred on (0, 0). */
  private stack(top: Content, bottom: Content, gap: number): Content {
    const height = top.height + gap + bottom.height;
    top.container.y = -height / 2 + top.height / 2;
    bottom.container.y = height / 2 - bottom.height / 2;
    const container = this.add.container(0, 0, [top.container, bottom.container]);
    return { container, width: Math.max(top.width, bottom.width), height };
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
    const words = this.row([this.textItem(`${info.word} · ${info.th}`, 32, '#1d2b4f', { fontStyle: '600' })], 0);
    return this.stack(top, words, 2);
  }

  private groupDoneContent(): Content {
    return this.row(
      GROUPS[this.groupIndex].map((letter, index) =>
        this.textItem(letter, 84, hex(STICKER_COLORS[index % STICKER_COLORS.length]), {
          stroke: '#1d2b4f',
          strokeThickness: 6,
        }),
      ),
      12,
    );
  }

  private nameContent(): Content {
    const info = buildInfo(this.buildId);
    const top = this.row([this.textItem(info.emoji, 70, '#1d2b4f'), this.textItem(info.name, 58, '#1d2b4f')], 14);
    const thai = this.row([this.textItem(info.th, 32, '#1f9d55', { fontStyle: '600' })], 0);
    return this.stack(top, thai, 0);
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

  // ---------------------------------------------------------------- pieces

  /** White round sticker with the letter, in a coloured ring. */
  private makeSticker(letter: string, color: number, radius: number): Phaser.GameObjects.Container {
    const sticker = this.add.container(0, 0);
    const g = this.add.graphics();
    g.fillStyle(0x000000, 0.18);
    g.fillCircle(2, 3, radius);
    g.fillStyle(color, 1);
    g.fillCircle(0, 0, radius);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(0, 0, radius * 0.8);
    const descender = /[gjpqy]/.test(letter);
    const label = this.text(0, descender ? -radius * 0.14 : 0, letter, radius * 1.25, hex(shade(color, -0.35)));
    sticker.add([g, label]);
    return sticker;
  }

  private makeBlock(letter: string, piece: number, color: number, x: number, y: number): Block {
    const { S } = this.L;
    const [x1, y1, x2, y2] = this.art.pieces[piece].box;
    const bw = x2 - x1;
    const bh = y2 - y1;
    // Wide pieces may stick out of their box a little, so they don't end up tiny.
    const fit = clamp(Math.min((S * 1.18) / bw, (S - 8) / bh), 0.2, 1.6);
    const artCY = S / 2 - (bh * fit) / 2;
    const container = this.add.container(x, y).setDepth(50);
    const g = this.add.graphics();
    this.art.pieces[piece].draw(new Pen(g));
    g.setScale(fit);
    g.setPosition(-((x1 + x2) / 2) * fit, artCY - ((y1 + y2) / 2) * fit);
    const radius = S * 0.27;
    const stickerY = clamp(artCY, -S / 2 + radius, S / 2 - radius);
    const sticker = this.makeSticker(letter, color, radius);
    sticker.y = stickerY;
    container.add([g, sticker]);
    return {
      letter,
      piece,
      color,
      container,
      fit,
      artTop: S / 2 - bh * fit,
      artHalfW: (bw * fit) / 2,
      artCY,
      stickerY,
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
    };
  }

  private syncBlock(block: Block): void {
    block.container.setPosition(block.x, block.y);
    block.container.setRotation(block.rotation);
  }

  /** Free spot on the ground near x, so dropped pieces never sit inside each other. */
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
    const gap = (pileMaxX - pileMinX - S) / Math.max(1, count - 1);
    const random = Math.random;
    // Wrong pieces are shaped like parts that are still missing too, so the shape never
    // gives the answer away: only the letter does.
    const shapes = round.blocks.map((letter) =>
      letter === round.answer ? this.answerPiece : this.remaining[Math.floor(random() * this.remaining.length)],
    );
    const colors = Phaser.Utils.Array.Shuffle([...STICKER_COLORS]);
    let landed = 0;
    round.blocks.forEach((letter, index) => {
      const jitter = Math.max(0, Math.min(gap * 0.15, (gap - S - 8) / 2));
      const x = pileMinX + S / 2 + gap * index + (random() * 2 - 1) * jitter;
      const block = this.makeBlock(letter, shapes[index], colors[index % colors.length], x, -S);
      const rest = groundY - S / 2;
      block.rotation = (random() - 0.5) * 0.1;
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

  // ---------------------------------------------------------------- geometry

  private overBoard(x: number): boolean {
    const { L } = this;
    return x > L.boardLeft - L.S * 0.3 && x < L.boardRight + L.S * 0.3;
  }

  /** Highest point (smallest y) of the pile, the blueprint and the ground under [x1, x2]. */
  private surfaceTop(x1: number, x2: number, ignore: Block | null = null): number {
    const { S, groundY, boardLeft, boardRight } = this.L;
    let top = groundY;
    for (const block of this.pile) {
      if (block === ignore || block.state !== 'pile') continue;
      const half = Math.min(S / 2, block.artHalfW + 4);
      if (x2 > block.x - half && x1 < block.x + half) top = Math.min(top, block.y + block.artTop);
    }
    if (x2 > boardLeft && x1 < boardRight) top = Math.min(top, this.boardTop - 4);
    return top;
  }

  /** Rope length that lifts a carried piece clear of the pile and the blueprint. */
  private clearRope(): number {
    const { S, jibY, groundY } = this.L;
    const obstacles = Math.min(this.boardTop, groundY - S);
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

  /** The finger holds the hook (empty) or the carried piece (loaded). */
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

  startBuild(groupIndex: number, rounds: Round[], buildId: BuildId, themeId: ThemeId): void {
    this.generation += 1;
    this.groupIndex = groupIndex;
    this.buildId = buildId;
    this.art = BUILD_ART[buildId];
    this.theme = THEMES[themeId];
    this.rounds = rounds;
    this.roundIndex = 0;
    this.remaining = this.art.pieces.map((_, index) => index);
    this.locked = true;
    this.pending = null;
    this.dragging = false;
    this.autoDone = null;
    this.hookMode = 'free';
    this.stopFx();
    this.clearPile();

    this.endingTween?.stop();
    this.endingTween = null;
    this.tweens.killTweensOf(this.buildLayer.list);
    this.tweens.killTweensOf(this.placed.flatMap((placed) => [placed.container, placed.sticker]));
    this.buildLayer.removeAll(true);
    this.mover = null;
    this.order.clear();
    this.placed = [];
    this.tweens.killTweensOf(this.nightShade);
    this.nightShade.setAlpha(0);
    this.cameras.main.resetFX();

    this.paintBackdrop(themeId);
    this.drawBoard();
    this.board.setScale(1, 0);
    this.tweens.add({ targets: this.board, scaleY: 1, duration: 420, ease: 'Back.easeOut' });

    this.targetX = (this.L.pileMinX + this.L.pileMaxX) / 2;
    this.ropeTarget = this.clearRope();
    this.later(450, () => this.startRound());
  }

  /** delayedCall that is ignored once a different build has started. */
  private later(ms: number, callback: () => void): void {
    const generation = this.generation;
    this.time.delayedCall(ms, () => {
      if (generation === this.generation) callback();
    });
  }

  private wait(ms: number): Promise<boolean> {
    const generation = this.generation;
    return new Promise((resolve) => {
      this.time.delayedCall(ms, () => resolve(generation === this.generation));
    });
  }

  private startRound(): void {
    const round = this.rounds[this.roundIndex];
    this.answerPiece = this.remaining[Math.floor(Math.random() * this.remaining.length)];
    this.showOnSign(this.cardContent(round.card));
    this.spawnPile(round, () => {
      this.locked = false;
      this.bridge.speak(round.say);
      this.bridge.onRoundStart(round, this.roundIndex, this.rounds.length);
    });
  }

  private landOnBoard(block: Block): void {
    const round = this.rounds[this.roundIndex];
    // While the last answer is being celebrated, a stray piece just slides off.
    if (!this.locked) {
      const correct = block.letter === round.answer;
      this.bridge.onAttempt(correct);
      if (correct) {
        this.placeBlock(block, round);
        return;
      }
      // Wrong letter: the blueprint shakes the piece off and it tumbles back to the pile.
      this.shakeBoard();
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
        block.y = (1 - t) * (1 - t) * fromY + 2 * (1 - t) * t * peak + t * t * restY;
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

  /** Adds an object to the build in drawing order (back pieces first). */
  private addToBuild(object: Phaser.GameObjects.GameObject, z: number): void {
    this.order.set(object, z);
    const index = this.buildLayer.list.filter((child) => (this.order.get(child) ?? 0) <= z).length;
    this.buildLayer.addAt(object, index);
  }

  private placeBlock(block: Block, round: Round): void {
    const { L } = this;
    const k = L.buildScale;
    this.locked = true;
    this.pending = null;
    block.state = 'busy';
    this.remaining = this.remaining.filter((piece) => piece !== block.piece);

    const art = this.art.pieces[block.piece];
    const [x1, y1, x2, y2] = art.box;
    const cx = (x1 + x2) / 2;
    const cy = (y1 + y2) / 2;
    const container = this.add.container(0, 0);
    const g = this.add.graphics();
    art.draw(new Pen(g));
    g.setPosition(-cx, -cy);
    const radius = (L.S * 0.27 * 0.7) / k;
    const sticker = this.makeSticker(block.letter, block.color, radius);
    container.add([g, sticker]);
    this.addToBuild(container, block.piece);

    // Start exactly where the piece hangs now, then fly into its slot.
    const startScale = block.fit / k;
    container.setPosition((block.x - L.buildCX) / k, (block.y + block.artCY - L.groundY) / k);
    container.setScale(startScale).setRotation(block.rotation);
    sticker.setScale(k / (0.7 * block.fit));
    sticker.y = (block.stickerY - block.artCY) / block.fit;
    this.tweens.add({ targets: sticker, scale: 1, y: 0, duration: 420, ease: 'Quad.easeOut' });
    this.tweens.add({
      targets: container,
      x: cx,
      y: cy,
      scale: 1,
      rotation: 0,
      duration: 420,
      ease: 'Back.easeOut',
      onComplete: () => {
        const wx = L.buildCX + cx * k;
        const wy = L.groundY + cy * k;
        this.sparks.explode(18, wx, wy);
        this.tweens.add({ targets: container, scale: 1.06, duration: 110, yoyo: true });
      },
    });
    block.container.destroy();
    this.placed.push({ piece: block.piece, container, sticker });

    const question = this.board.getData('question') as Phaser.GameObjects.Text | undefined;
    if (question?.active && this.placed.length >= 2) {
      this.tweens.killTweensOf(question);
      this.tweens.add({ targets: question, alpha: 0, scale: 0.3, duration: 300, onComplete: () => question.destroy() });
    }

    this.ghostGfx.clear();
    this.showOnSign(this.successContent(round));
    this.bridge.speak(round.praise);
    this.bridge.onPiecePlaced(this.placed.length, this.rounds.length);
    this.later(380, () => this.clearPile());

    if (this.roundIndex + 1 >= this.rounds.length) {
      this.later(1300, () => void this.finishBuild());
      return;
    }
    this.later(1700, () => {
      this.roundIndex += 1;
      this.ropeTarget = Math.min(this.ropeTarget, this.clearRope());
      this.startRound();
    });
  }

  private shakeBoard(): void {
    const { buildCX } = this.L;
    this.tweens.killTweensOf(this.board);
    this.board.x = buildCX;
    this.buildLayer.x = buildCX;
    this.tweens.add({
      targets: [this.board, this.buildLayer],
      x: { from: buildCX - 6, to: buildCX + 6 },
      duration: 60,
      yoyo: true,
      repeat: 3,
      onComplete: () => {
        this.board.setX(buildCX);
        this.buildLayer.setX(buildCX);
      },
    });
  }

  /** A rocket rises and bursts with a flash. */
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

  // ---------------------------------------------------------------- the finale

  private async finishBuild(): Promise<void> {
    const { L } = this;
    const k = L.buildScale;
    this.locked = true;
    this.ghostGfx.clear();
    this.showOnSign(this.groupDoneContent());
    void this.autoMove((L.pileMinX + L.pileMaxX) / 2, ROPE_MIN + 10);

    // The letter stickers pop off one by one.
    this.placed.forEach((placed, index) => {
      this.later(250 + index * 120, () => {
        const wx = L.buildCX + placed.container.x * k;
        const wy = L.groundY + placed.container.y * k;
        this.sparks.explode(10, wx, wy);
        this.tweens.add({
          targets: placed.sticker,
          scale: 1.5,
          y: -60 / k,
          alpha: 0,
          duration: 420,
          ease: 'Quad.easeOut',
        });
      });
    });
    if (!(await this.wait(1100))) return;

    // The blueprint folds away and the build stands on its own.
    this.tweens.add({ targets: this.board, scaleY: 0, alpha: 0, duration: 380, ease: 'Quad.easeIn' });
    if (!(await this.wait(450))) return;

    this.showOnSign(this.nameContent());
    this.bridge.speak([buildInfo(this.buildId).name]);
    this.tweens.add({ targets: this.buildLayer, scale: k * 1.06, duration: 160, yoyo: true, ease: 'Quad.easeOut' });
    if (!(await this.wait(700))) return;

    const duration = this.playEnding();
    const top = this.boardTop;
    const bursts = [
      { x: L.buildCX - 120, y: top - 60 },
      { x: L.buildCX + 110, y: top - 100 },
      { x: L.buildCX, y: top - 150 },
      { x: (L.pileMinX + L.pileMaxX) / 2, y: top - 90 },
      { x: L.pileMinX + 60, y: top - 40 },
    ];
    bursts.forEach((burst, index) => {
      this.later(300 + index * Math.min(600, duration / bursts.length), () =>
        this.firework(burst.x, Math.max(70, burst.y), L.groundY - 40),
      );
    });
    this.later(duration + 500, () => {
      this.stopFx();
      this.bridge.onBuildDone();
    });
  }

  /** Point in build space → screen, following the moving part of the build. */
  private moverPoint(x: number, y: number): { x: number; y: number } {
    const { L } = this;
    const k = L.buildScale;
    const mover = this.mover;
    if (!mover) return { x: L.buildCX + x * k, y: L.groundY + y * k };
    const cos = Math.cos(mover.rotation);
    const sin = Math.sin(mover.rotation);
    return {
      x: L.buildCX + (mover.x + x * cos - y * sin) * k,
      y: L.groundY + (mover.y + x * sin + y * cos) * k,
    };
  }

  /** Starts the build's ending and returns how long it lasts (ms). */
  private playEnding(): number {
    const { L } = this;
    const k = L.buildScale;
    const kind = this.art.ending;
    const duration = ENDING_MS[kind];
    const stay = new Set(this.art.stay ?? []);

    // Everything that moves goes into one container, which the pose function drives.
    const mover = this.add.container(0, 0);
    this.mover = mover;
    this.placed
      .filter((placed) => !stay.has(placed.piece))
      .sort((a, b) => a.piece - b.piece)
      .forEach((placed) => {
        this.buildLayer.remove(placed.container);
        mover.add(placed.container);
      });
    this.addToBuild(mover, stay.size ? Math.min(...stay) - 0.5 : 0);

    const offRight = (L.W - L.buildCX) / k + 220;
    const up = L.groundY / k + 320;
    const pose = (t: number): Pose => {
      switch (kind) {
        case 'drive': {
          if (t < 0.15) return { x: Math.sin(t * 220) * 2, y: 0, rotation: 0 };
          const u = (t - 0.15) / 0.85;
          return { x: offRight * easeIn(u), y: -Math.abs(Math.sin(u * 40)) * 3, rotation: -0.02 };
        }
        case 'walk':
        case 'stomp': {
          const steps = kind === 'stomp' ? 16 : 22;
          const u = Math.max(0, t - 0.1) / 0.9;
          return {
            x: offRight * (u * u * 0.4 + u * 0.6),
            y: -Math.abs(Math.sin(u * steps)) * (kind === 'stomp' ? 12 : 8),
            rotation: Math.sin(u * steps) * 0.04,
          };
        }
        case 'sail':
          return { x: offRight * easeIn(t), y: Math.sin(t * 22) * 4, rotation: Math.sin(t * 16) * 0.05 };
        case 'float':
          return { x: Math.sin(t * 9) * 24, y: -up * easeIn(t), rotation: Math.sin(t * 9) * 0.05 };
        case 'launch': {
          if (t < 0.3) return { x: Math.sin(t * 400) * 3, y: 0, rotation: 0 };
          const u = (t - 0.3) / 0.7;
          return { x: 0, y: -up * u * u * u, rotation: 0 };
        }
        case 'takeoff': {
          const climb = clamp((t - 0.4) / 0.6, 0, 1);
          return { x: offRight * easeIn(t), y: -up * 0.8 * easeIn(climb), rotation: -0.25 * clamp(climb * 4, 0, 1) };
        }
        case 'fly':
          return {
            x: offRight * Math.pow(t, 1.4),
            y: -up * 0.45 * t + Math.sin(t * 14) * 26,
            rotation: Math.sin(t * 14) * 0.08 - 0.08,
          };
        case 'rise': {
          const lift = clamp((t - 0.25) / 0.75, 0, 1);
          const away = clamp((t - 0.55) / 0.45, 0, 1);
          return { x: offRight * easeIn(away), y: -up * 0.7 * easeIn(lift), rotation: away > 0 ? 0.12 : 0 };
        }
        case 'dance': {
          const beat = Math.sin(t * Math.PI * 8);
          return { x: 0, y: -Math.abs(beat) * 40 * (1 - t * 0.3), rotation: beat * 0.14 * (1 - t) };
        }
        case 'dive': {
          if (t < 0.4) return { x: 0, y: Math.sin(t * 20) * 4, rotation: 0 };
          const u = (t - 0.4) / 0.6;
          return { x: offRight * 0.3 * u, y: 140 * easeIn(u), rotation: 0.35 * easeOut(u), alpha: 1 - u };
        }
        case 'glow':
        default:
          return { x: 0, y: 0, rotation: 0 };
      }
    };

    const spinning = this.art.spin !== undefined ? this.placed.find((placed) => placed.piece === this.art.spin) : undefined;
    const state = { t: 0 };
    let lastStep = 0;
    this.endingTween = this.tweens.add({
      targets: state,
      t: 1,
      duration,
      onUpdate: () => {
        const p = pose(state.t);
        mover.setPosition(p.x, p.y).setRotation(p.rotation).setAlpha(p.alpha ?? 1);
        if (spinning) spinning.container.scaleX = Math.cos(state.t * 90);
        if (kind === 'stomp') {
          const step = Math.floor((Math.max(0, state.t - 0.1) / 0.9) * 16 / Math.PI);
          if (step !== lastStep) {
            lastStep = step;
            this.cameras.main.shake(140, 0.006);
          }
        }
      },
    });

    if (kind === 'glow' || this.theme.night) {
      this.tweens.add({ targets: this.nightShade, alpha: kind === 'glow' ? 0.5 : 0.25, duration: 700 });
    }
    if (kind === 'glow') this.glowBuild();

    const fx = this.art.fx;
    if (fx) {
      const every = fx.kind === 'lanterns' ? 260 : fx.kind === 'hearts' || fx.kind === 'notes' ? 300 : 90;
      this.fxTimer = this.time.addEvent({
        delay: every,
        loop: true,
        callback: () => {
          const point = this.moverPoint(fx.x, fx.y);
          if (point.x < -60 || point.x > L.W + 60 || point.y < -60) return;
          this.spawnFx(fx.kind, point.x, point.y);
        },
      });
    }
    return duration;
  }

  /** Warm light behind a building that stays (temple, castle). */
  private glowBuild(): void {
    const glow = this.add.graphics();
    [180, 140, 100].forEach((radius, index) => {
      glow.fillStyle(0xffd166, [0.12, 0.18, 0.25][index]);
      glow.fillCircle(0, -130, radius);
    });
    glow.setAlpha(0);
    this.addToBuild(glow, -1);
    this.tweens.add({ targets: glow, alpha: 1, duration: 700 });
    this.tweens.add({ targets: glow, scale: 1.08, duration: 600, yoyo: true, repeat: -1, delay: 700 });
    this.placed.forEach((placed, index) => {
      this.tweens.add({ targets: placed.container, scale: 1.05, duration: 220, yoyo: true, delay: 300 + index * 140 });
    });
  }

  private spawnFx(kind: FxKind, x: number, y: number): void {
    const random = Math.random;
    const track = <T extends Phaser.GameObjects.GameObject>(object: T): T => {
      this.fxObjects.push(object);
      return object;
    };
    const done = (object: Phaser.GameObjects.GameObject) => () => {
      this.fxObjects = this.fxObjects.filter((item) => item !== object);
      object.destroy();
    };
    if (kind === 'hearts' || kind === 'notes') {
      const symbol = kind === 'hearts' ? '❤️' : random() < 0.5 ? '🎵' : '🎶';
      const label = track(this.text(x + (random() - 0.5) * 40, y, symbol, 26 + random() * 10, '#ff4d6d').setDepth(95));
      this.tweens.add({
        targets: label,
        y: y - 90 - random() * 40,
        x: label.x + (random() - 0.5) * 50,
        alpha: 0,
        duration: 1100,
        onComplete: done(label),
      });
      return;
    }
    const g = track(this.add.graphics().setDepth(95));
    g.setPosition(x, y);
    if (kind === 'smoke' || kind === 'steam') {
      g.fillStyle(kind === 'smoke' ? 0x9aa0a8 : 0xffffff, kind === 'smoke' ? 0.7 : 0.85);
      g.fillCircle(0, 0, kind === 'smoke' ? 8 : 11);
      this.tweens.add({
        targets: g,
        x: x - 30 - random() * 30,
        y: y - 40 - random() * (kind === 'steam' ? 60 : 20),
        scale: 2.6,
        alpha: 0,
        duration: 800,
        onComplete: done(g),
      });
    } else if (kind === 'fire') {
      g.fillStyle(random() < 0.5 ? 0xffb703 : 0xff5a1f, 1);
      g.fillCircle(0, 0, 9 + random() * 6);
      this.tweens.add({
        targets: g,
        x: x + (random() - 0.5) * 30,
        y: y + 30 + random() * 30,
        scale: 0.2,
        alpha: 0,
        duration: 420,
        onComplete: done(g),
      });
    } else if (kind === 'water') {
      g.fillStyle(random() < 0.5 ? 0x7fc8ff : 0xbfe6ff, 1);
      g.fillCircle(0, 0, 4 + random() * 3);
      const dx = (random() - 0.5) * 110;
      this.tweens.add({ targets: g, x: x + dx, duration: 700, onComplete: done(g) });
      this.tweens.add({ targets: g, y: y - 50 - random() * 50, duration: 350, yoyo: true, ease: 'Quad.easeOut' });
      this.tweens.add({ targets: g, alpha: 0, duration: 700, ease: 'Quad.easeIn' });
    } else {
      // Lanterns float up slowly, glowing.
      g.fillStyle(0xffb703, 0.3);
      g.fillCircle(0, 0, 22);
      g.fillStyle(0xff8a1f, 1);
      g.fillRoundedRect(-9, -12, 18, 24, 6);
      g.fillStyle(0xffe08a, 1);
      g.fillRect(-4, -6, 8, 12);
      g.setPosition(x + (random() - 0.5) * 220, y + random() * 60);
      this.tweens.add({
        targets: g,
        y: g.y - 260 - random() * 120,
        x: g.x + (random() - 0.5) * 80,
        alpha: 0,
        duration: 2600,
        ease: 'Sine.easeOut',
        onComplete: done(g),
      });
    }
  }

  private stopFx(): void {
    this.fxTimer?.remove();
    this.fxTimer = null;
    this.tweens.killTweensOf(this.fxObjects);
    this.fxObjects.forEach((object) => object.destroy());
    this.fxObjects = [];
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

    // Nothing passes through the pile or the blueprint: the rope shortens instead.
    const hook = this.hookPos();
    let maxHookY: number;
    if (this.held) {
      const cx = hook.x + Math.sin(this.theta) * (LOAD_OFFSET + L.S / 2);
      const half = Math.min(L.S / 2, this.held.artHalfW + 2);
      maxHookY = this.surfaceTop(cx - half, cx + half) - 2 - LOAD_OFFSET - L.S;
    } else {
      maxHookY = this.surfaceTop(hook.x - 8, hook.x + 8) - HOOK_TIP;
    }
    if (hook.y > maxHookY) {
      this.rope = Math.max(ROPE_MIN, (maxHookY - L.jibY - 8) / Math.cos(this.theta));
      if (this.hookMode === 'lowering') this.touchDown();
      // The carried piece is just above whatever is below it: unhook it there.
      if (this.hookMode === 'placing') this.release();
    } else if (this.hookMode === 'lowering' && hook.y >= L.groundY - HOOK_TIP - 1) {
      this.touchDown();
    }

    // Waiting for the trolley to arrive, and for the swing to calm down, before lowering
    // (grabbing should never fail because of the swing) or dropping (a small sway is left,
    // so a hurried drop still lands a little off).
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

  /** The hook reached something while lowering: grab a piece under it, or come back up. */
  private touchDown(): void {
    const { S } = this.L;
    const hook = this.hookPos();
    // Generous: a piece counts as "under the hook" up to a few pixels past its box edge.
    const target = this.pile
      .filter((block) => block.state === 'pile' && Math.abs(block.x - hook.x) < S / 2 + 10)
      .sort((a, b) => Math.abs(a.x - hook.x) - Math.abs(b.x - hook.x))[0];
    if (target && hook.y + HOOK_TIP >= target.y + target.artTop - 8) {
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
    const { S, W } = this.L;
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
      if (this.overBoard(block.x)) {
        if (bottom >= this.boardTop - 4) {
          this.falling = this.falling.filter((item) => item !== block);
          this.syncBlock(block);
          this.landOnBoard(block);
          continue;
        }
      } else {
        const half = Math.min(S / 2, block.artHalfW + 2);
        const landY = this.surfaceTop(block.x - half, block.x + half);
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
}
