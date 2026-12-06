import * as Phaser from 'phaser';
import type { MazeThemeId } from '../mazeThemes';

// The maze's looks, all drawn in code. Each theme draws a board (walls + paths + the strip
// under the maze where the buttons sit) and two 64×64 textures: `enemy-<theme>` and
// `goal-<theme>`. The board is drawn over the same maze, so a theme can be swapped mid-game.

export type BoardInfo = {
  maze: number[][];
  rows: number;
  cols: number;
  /** Tile size in pixels. */
  t: number;
  canvasHeight: number;
};

type Scene = Phaser.Scene;

/** Style of the "Moves: 3/5" label and the colour behind the canvas, per theme. */
export const THEME_SCENE_STYLE: Record<MazeThemeId, { labelBg: string; cameraBg: string }> = {
  beach: { labelBg: 'rgba(8, 72, 102, 0.85)', cameraBg: '#f2d9a2' },
  jungle: { labelBg: 'rgba(27, 94, 32, 0.9)', cameraBg: '#2e4a1e' },
  temple: { labelBg: 'rgba(110, 20, 20, 0.9)', cameraBg: '#e8dcc0' },
  'night-market': { labelBg: 'rgba(74, 20, 140, 0.9)', cameraBg: '#1f2340' },
};

const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: T[]): T => items[Math.floor(Math.random() * items.length)];

function helpers(info: BoardInfo) {
  const { maze, rows, cols, t } = info;
  const isWall = (x: number, y: number) => maze[y]?.[x] !== 0;
  const forCells = (wall: boolean, draw: (x: number, y: number) => void) => {
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (isWall(x, y) === wall) draw(x, y);
  };
  // One layer of path: a rounded square per cell, plus a bridge to the next cell so the
  // joins stay straight and only the outer corners are rounded. Stack layers that shrink
  // (grow > 0 first) to give the paths an edge.
  const pathLayer = (g: Phaser.GameObjects.Graphics, grow: number, radius: number, color: number, alpha = 1) => {
    g.fillStyle(color, alpha);
    forCells(false, (x, y) => {
      g.fillRoundedRect(x * t - grow, y * t - grow, t + grow * 2, t + grow * 2, radius);
      if (!isWall(x + 1, y)) g.fillRect(x * t + t / 2, y * t - grow, t, t + grow * 2);
      if (!isWall(x, y + 1)) g.fillRect(x * t - grow, y * t + t / 2, t + grow * 2, t);
    });
  };
  /** Keep decorations off the start (top left) and the goal (bottom right). */
  const nearEnds = (x: number, y: number) => (x <= 2 && y <= 2) || (x >= cols - 3 && y >= rows - 3);
  return { isWall, forCells, pathLayer, nearEnds };
}

/** Draws the board for a theme. Returns everything it created, so it can be removed later. */
export function drawThemeBoard(scene: Scene, theme: MazeThemeId, info: BoardInfo): Phaser.GameObjects.GameObject[] {
  switch (theme) {
    case 'jungle':
      return drawJungle(scene, info);
    case 'temple':
      return drawTemple(scene, info);
    case 'night-market':
      return drawNightMarket(scene, info);
    default:
      return drawBeach(scene, info);
  }
}

// ── 🏖️ Beach: the walls are open sea and the paths are sandbars with a foamy edge ──

function drawBeach(scene: Scene, info: BoardInfo) {
  const { rows, cols, t, canvasHeight } = info;
  const { isWall, forCells, pathLayer, nearEnds } = helpers(info);
  const width = cols * t;
  const height = rows * t;
  const sea = scene.add.graphics();

  // Sea, a little deeper toward the bottom.
  const shallow = Phaser.Display.Color.ValueToColor(0x46c4e0);
  const deep = Phaser.Display.Color.ValueToColor(0x1683b3);
  const bands = 14;
  for (let i = 0; i < bands; i++) {
    const c = Phaser.Display.Color.Interpolate.ColorWithColor(shallow, deep, bands - 1, i);
    sea.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
    sea.fillRect(0, (i * height) / bands, width, height / bands + 1);
  }

  // Rocks poking out of the water.
  for (let y = 1; y < rows - 1; y++) {
    for (let x = 1; x < cols - 1; x++) {
      if (!isWall(x, y) || Math.random() > 0.06) continue;
      const cx = (x + 0.5) * t;
      const cy = (y + 0.55) * t;
      sea.fillStyle(0xffffff, 0.35);
      sea.fillEllipse(cx, cy + t * 0.12, t * 0.78, t * 0.42);
      sea.fillStyle(0x6d7b83, 1);
      sea.fillEllipse(cx, cy, t * 0.58, t * 0.4);
      sea.fillStyle(0x9aa8ae, 1);
      sea.fillEllipse(cx - t * 0.08, cy - t * 0.06, t * 0.3, t * 0.18);
    }
  }

  // Foam, then wet sand, then dry sand: the overlap gives each sandbar a soft shoreline.
  const sand = scene.add.graphics();
  pathLayer(sand, 4, 9, 0xeefbff);
  pathLayer(sand, 1.5, 6, 0xcfa965);
  pathLayer(sand, -1, 4, 0xf4dfaa);

  // Grains of sand and the odd shell.
  forCells(false, (x, y) => {
    for (let i = 0; i < 4; i++) {
      sand.fillStyle(0xd9bd82, 0.9);
      sand.fillCircle(x * t + 3 + Math.random() * (t - 6), y * t + 3 + Math.random() * (t - 6), 1);
    }
    if (!nearEnds(x, y) && Math.random() < 0.07) {
      const sx = x * t + t * rand(0.3, 0.7);
      const sy = y * t + t * rand(0.3, 0.7);
      sand.fillStyle(0xf6a9a0, 1);
      sand.slice(sx, sy, t * 0.16, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(340), false);
      sand.fillPath();
      sand.lineStyle(1, 0xd77b74, 1);
      for (const a of [220, 250, 280, 310]) {
        const r = Phaser.Math.DegToRad(a);
        sand.lineBetween(sx, sy, sx + Math.cos(r) * t * 0.15, sy + Math.sin(r) * t * 0.15);
      }
    }
  });

  // Little waves on the open water; they shimmer slowly.
  const ripples = scene.add.graphics();
  ripples.lineStyle(2, 0xffffff, 1);
  forCells(true, (x, y) => {
    if (Math.random() > 0.3) return;
    const wx = x * t + t * rand(0.25, 0.55);
    const wy = y * t + t * rand(0.35, 0.75);
    const r = t * 0.14;
    ripples.beginPath();
    ripples.arc(wx, wy, r, Math.PI * 1.15, Math.PI * 1.85);
    ripples.strokePath();
    ripples.beginPath();
    ripples.arc(wx + r * 1.6, wy, r, Math.PI * 1.15, Math.PI * 1.85);
    ripples.strokePath();
  });
  ripples.setAlpha(0.3);
  scene.tweens.add({ targets: ripples, alpha: 0.6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

  // The beach under the controls, with surf along the edge of the sea.
  const shore = scene.add.graphics();
  shore.fillStyle(0xf2d9a2, 1);
  shore.fillRect(0, height, width, canvasHeight - height);
  shore.fillStyle(0xcfa965, 0.55);
  shore.fillRect(0, height + 4, width, 9);
  shore.fillStyle(0xeefbff, 1);
  shore.fillRect(0, height - 2, width, 6);
  for (let x = 0; x < width; x += 14) shore.fillCircle(x + 7, height + 4, 5 + (x % 3));
  shore.fillStyle(0xd9bd82, 0.8);
  for (let i = 0; i < 260; i++) {
    shore.fillCircle(Math.random() * width, height + 12 + Math.random() * (canvasHeight - height - 12), 1.2);
  }

  return [sea, sand, ripples, shore];
}

// ── 🌴 Jungle: thick leaves for walls, dirt trails for paths ──

function drawJungle(scene: Scene, info: BoardInfo) {
  const { rows, cols, t, canvasHeight } = info;
  const { forCells, pathLayer, nearEnds } = helpers(info);
  const width = cols * t;
  const height = rows * t;

  const leaves = scene.add.graphics();
  leaves.fillStyle(0x1f5a2a, 1);
  leaves.fillRect(0, 0, width, height);
  const leafColors = [0x2e7d32, 0x388e3c, 0x43a047, 0x1b5e20];
  forCells(true, (x, y) => {
    for (let i = 0; i < 3; i++) {
      leaves.fillStyle(pick(leafColors), 1);
      leaves.fillCircle(x * t + t * rand(0.15, 0.85), y * t + t * rand(0.15, 0.85), t * rand(0.28, 0.5));
    }
    leaves.fillStyle(0x81c784, 0.45);
    leaves.fillCircle(x * t + t * rand(0.2, 0.8), y * t + t * rand(0.2, 0.6), t * 0.12);
  });
  // A few jungle flowers.
  forCells(true, (x, y) => {
    if (Math.random() > 0.06) return;
    const cx = (x + 0.5) * t;
    const cy = (y + 0.5) * t;
    const petal = pick([0xf48fb1, 0xff8a65, 0xce93d8]);
    leaves.fillStyle(petal, 1);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      leaves.fillCircle(cx + Math.cos(a) * t * 0.13, cy + Math.sin(a) * t * 0.13, t * 0.1);
    }
    leaves.fillStyle(0xffeb3b, 1);
    leaves.fillCircle(cx, cy, t * 0.07);
  });

  const trail = scene.add.graphics();
  pathLayer(trail, 2.5, 7, 0x4e342e);
  pathLayer(trail, 0.5, 5, 0x9c7048);
  pathLayer(trail, -3, 4, 0xb48558);
  forCells(false, (x, y) => {
    for (let i = 0; i < 3; i++) {
      trail.fillStyle(0x7b5a3c, 0.9);
      trail.fillCircle(x * t + rand(4, t - 4), y * t + rand(4, t - 4), rand(1, 2));
    }
    if (!nearEnds(x, y) && Math.random() < 0.06) {
      trail.fillStyle(0x66bb6a, 0.9);
      trail.fillEllipse(x * t + t * rand(0.3, 0.7), y * t + t * rand(0.3, 0.7), t * 0.3, t * 0.14);
    }
  });

  // Sunlight through the leaves, drifting slowly.
  const sun = scene.add.graphics();
  forCells(false, (x, y) => {
    if (Math.random() > 0.25) return;
    sun.fillStyle(0xfff59d, 1);
    sun.fillEllipse(x * t + t * rand(0.3, 0.7), y * t + t * rand(0.3, 0.7), t * 0.5, t * 0.3);
  });
  sun.setAlpha(0.08);
  scene.tweens.add({ targets: sun, alpha: 0.22, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

  // Jungle floor under the controls.
  const floor = scene.add.graphics();
  floor.fillStyle(0x2e4a1e, 1);
  floor.fillRect(0, height, width, canvasHeight - height);
  floor.lineStyle(2, 0x558b2f, 1);
  for (let i = 0; i < 90; i++) {
    const gx = Math.random() * width;
    const gy = height + 10 + Math.random() * (canvasHeight - height - 14);
    floor.lineBetween(gx, gy, gx - 3, gy - 7);
    floor.lineBetween(gx, gy, gx + 3, gy - 8);
  }

  return [leaves, trail, sun, floor];
}

// ── 🛕 Temple: red walls with gold patterns, marble floor tiles ──

function drawTemple(scene: Scene, info: BoardInfo) {
  const { rows, cols, t, canvasHeight } = info;
  const { forCells, pathLayer, nearEnds } = helpers(info);
  const width = cols * t;
  const height = rows * t;

  const walls = scene.add.graphics();
  walls.fillStyle(0x6b1515, 1);
  walls.fillRect(0, 0, width, height);
  forCells(true, (x, y) => {
    walls.fillStyle(0x8e2020, 1);
    walls.fillRect(x * t + 1, y * t + 1, t - 2, t - 2);
    if ((x + y) % 2 === 0) {
      const cx = (x + 0.5) * t;
      const cy = (y + 0.5) * t;
      const s = t * 0.2;
      walls.fillStyle(0xd4a017, 0.9);
      walls.fillTriangle(cx, cy - s, cx - s, cy, cx + s, cy);
      walls.fillTriangle(cx, cy + s, cx - s, cy, cx + s, cy);
    }
  });

  const floor = scene.add.graphics();
  pathLayer(floor, 2.5, 3, 0xc9a227);
  pathLayer(floor, 0, 2, 0xf7f1e3);
  floor.lineStyle(1, 0xe2d6b8, 1);
  forCells(false, (x, y) => floor.strokeRect(x * t + 0.5, y * t + 0.5, t - 1, t - 1));
  // Marigold offerings here and there.
  forCells(false, (x, y) => {
    if (nearEnds(x, y) || Math.random() > 0.05) return;
    const cx = x * t + t * rand(0.35, 0.65);
    const cy = y * t + t * rand(0.35, 0.65);
    floor.fillStyle(0xff9800, 1);
    floor.fillCircle(cx, cy, t * 0.13);
    floor.fillStyle(0xffc107, 1);
    floor.fillCircle(cx, cy, t * 0.07);
  });

  // Gold glints on the wall patterns.
  const glints = scene.add.graphics();
  forCells(true, (x, y) => {
    if ((x + y) % 2 !== 0 || Math.random() > 0.2) return;
    glints.fillStyle(0xfff8e1, 1);
    glints.fillCircle((x + 0.5) * t, (y + 0.5) * t, t * 0.06);
  });
  glints.setAlpha(0.2);
  scene.tweens.add({ targets: glints, alpha: 0.9, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

  // Courtyard paving under the controls.
  const yard = scene.add.graphics();
  yard.fillStyle(0xe8dcc0, 1);
  yard.fillRect(0, height, width, canvasHeight - height);
  yard.fillStyle(0xc9a227, 1);
  yard.fillRect(0, height, width, 4);
  yard.lineStyle(1, 0xcdbd98, 1);
  for (let row = 0, y = height + 4; y < canvasHeight; row++, y += 22) {
    yard.lineBetween(0, y, width, y);
    for (let x = row % 2 === 0 ? 0 : 22; x < width; x += 44) yard.lineBetween(x, y, x, y + 22);
  }

  return [walls, floor, glints, yard];
}

// ── 🏮 Night market: stalls with striped awnings, a dark street with fairy lights ──

function drawNightMarket(scene: Scene, info: BoardInfo) {
  const { cols, rows, t, canvasHeight } = info;
  const { forCells, pathLayer } = helpers(info);
  const width = cols * t;
  const height = rows * t;

  const stalls = scene.add.graphics();
  stalls.fillStyle(0x161a33, 1);
  stalls.fillRect(0, 0, width, height);
  const awnings = [0xe53935, 0x43a047, 0x1e88e5, 0xfdd835, 0x8e24aa, 0xfb8c00];
  forCells(true, (x, y) => {
    if (Math.random() < 0.35) {
      // A stall: striped awning on top, a counter with goods below.
      const color = pick(awnings);
      const stripe = t / 4;
      for (let i = 0; i < 4; i++) {
        stalls.fillStyle(i % 2 === 0 ? color : 0xffffff, 1);
        stalls.fillRect(x * t + i * stripe, y * t + 1, stripe, t * 0.42);
      }
      stalls.fillStyle(0x4e342e, 1);
      stalls.fillRect(x * t + 1, y * t + t * 0.55, t - 2, t * 0.4);
      for (let i = 0; i < 3; i++) {
        stalls.fillStyle(pick([0xffca28, 0xef5350, 0x66bb6a, 0xffffff]), 1);
        stalls.fillCircle(x * t + t * (0.22 + i * 0.28), y * t + t * 0.62, t * 0.08);
      }
    } else if (Math.random() < 0.35) {
      stalls.fillStyle(0xffe082, 0.55);
      stalls.fillRect(x * t + t * rand(0.2, 0.6), y * t + t * rand(0.2, 0.6), t * 0.18, t * 0.18);
    }
  });

  const street = scene.add.graphics();
  pathLayer(street, 2, 5, 0x0e1020);
  pathLayer(street, 0, 4, 0x3d4256);
  forCells(false, (x, y) => {
    street.fillStyle(0x2c3042, 1);
    street.fillCircle(x * t + rand(4, t - 4), y * t + rand(4, t - 4), 1.3);
  });

  // Fairy lights over the street, in two sets that twinkle out of step.
  const warm = [0xffd54f, 0xff8a65, 0xf06292, 0x81d4fa, 0xaed581];
  const lightsA = scene.add.graphics();
  const lightsB = scene.add.graphics();
  forCells(false, (x, y) => {
    if (Math.random() > 0.3) return;
    const g = Math.random() < 0.5 ? lightsA : lightsB;
    const cx = x * t + t * rand(0.25, 0.75);
    const cy = y * t + t * rand(0.25, 0.75);
    const color = pick(warm);
    g.fillStyle(color, 0.3);
    g.fillCircle(cx, cy, t * 0.2);
    g.fillStyle(color, 1);
    g.fillCircle(cx, cy, t * 0.07);
  });
  lightsA.setAlpha(0.4);
  scene.tweens.add({ targets: lightsA, alpha: 1, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
  scene.tweens.add({ targets: lightsB, alpha: 0.4, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

  // A string of red lanterns under the maze.
  const below = scene.add.graphics();
  below.fillStyle(0x1f2340, 1);
  below.fillRect(0, height, width, canvasHeight - height);
  below.lineStyle(2, 0x0e1020, 1);
  below.beginPath();
  below.moveTo(0, height + 8);
  for (let x = 0; x <= width; x += 42) below.lineTo(x, height + 8 + (x % 84 === 0 ? 0 : 8));
  below.strokePath();
  for (let x = 21; x < width; x += 42) {
    below.fillStyle(0xe53935, 1);
    below.fillEllipse(x, height + 24, 16, 20);
    below.fillStyle(0xffd54f, 1);
    below.fillRect(x - 4, height + 13, 8, 3);
    below.fillRect(x - 4, height + 32, 8, 3);
  }

  return [stalls, street, lightsA, lightsB, below];
}

// ── Enemy and goal pictures ──

export function ensureThemeTextures(scene: Scene, theme: MazeThemeId) {
  const enemyKey = `enemy-${theme}`;
  const goalKey = `goal-${theme}`;
  if (!scene.textures.exists(enemyKey)) drawTexture(scene, enemyKey, ENEMIES[theme]);
  if (!scene.textures.exists(goalKey)) drawTexture(scene, goalKey, GOALS[theme]);
}

function drawTexture(scene: Scene, key: string, draw: (g: Phaser.GameObjects.Graphics) => void) {
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  draw(g);
  g.generateTexture(key, 64, 64);
  g.destroy();
}

const shadow = (g: Phaser.GameObjects.Graphics) => {
  g.fillStyle(0x000000, 0.18);
  g.fillEllipse(33, 52, 46, 12);
};

const ENEMIES: Record<MazeThemeId, (g: Phaser.GameObjects.Graphics) => void> = {
  // A red crab.
  beach: (c) => {
    c.fillStyle(0x000000, 0.18);
    c.fillEllipse(33, 44, 44, 16);
    c.lineStyle(4, 0xb71c1c, 1);
    for (const dy of [0, 7, 14]) {
      c.lineBetween(20, 36 + dy / 2, 6, 34 + dy);
      c.lineBetween(44, 36 + dy / 2, 58, 34 + dy);
    }
    c.lineBetween(24, 30, 14, 20);
    c.lineBetween(40, 30, 50, 20);
    c.fillStyle(0xd32f2f, 1);
    c.fillCircle(13, 16, 8);
    c.fillCircle(51, 16, 8);
    c.fillStyle(0xf4dfaa, 1);
    c.fillTriangle(13, 16, 7, 6, 17, 7);
    c.fillTriangle(51, 16, 57, 6, 47, 7);
    c.fillStyle(0xe53935, 1);
    c.fillEllipse(32, 37, 38, 26);
    c.fillStyle(0xff8a80, 0.8);
    c.fillEllipse(26, 32, 14, 7);
    c.lineStyle(3, 0x8e0000, 1);
    c.lineBetween(27, 27, 25, 18);
    c.lineBetween(37, 27, 39, 18);
    c.fillStyle(0xffffff, 1);
    c.fillCircle(25, 17, 4.5);
    c.fillCircle(39, 17, 4.5);
    c.fillStyle(0x111111, 1);
    c.fillCircle(25.5, 17.5, 2.2);
    c.fillCircle(39.5, 17.5, 2.2);
  },
  // A coiled green snake.
  jungle: (g) => {
    shadow(g);
    g.fillStyle(0x2e7d32, 1);
    g.fillCircle(30, 40, 18);
    g.fillStyle(0x66bb6a, 1);
    g.fillCircle(30, 40, 12);
    g.fillStyle(0x2e7d32, 1);
    g.fillCircle(30, 40, 6);
    g.fillStyle(0xfdd835, 1);
    for (const a of [0.3, 1.3, 2.3, 3.3, 4.3]) g.fillCircle(30 + Math.cos(a) * 15, 40 + Math.sin(a) * 15, 2.2);
    g.lineStyle(9, 0x2e7d32, 1);
    g.lineBetween(38, 30, 44, 18);
    g.fillStyle(0x388e3c, 1);
    g.fillEllipse(46, 14, 20, 14);
    g.fillStyle(0xffffff, 1);
    g.fillCircle(42, 11, 3.5);
    g.fillCircle(50, 11, 3.5);
    g.fillStyle(0x111111, 1);
    g.fillCircle(42.5, 11.5, 1.8);
    g.fillCircle(50.5, 11.5, 1.8);
    g.lineStyle(2, 0xd32f2f, 1);
    g.lineBetween(55, 16, 61, 14);
    g.lineBetween(55, 16, 61, 19);
  },
  // A little white ghost.
  temple: (g) => {
    shadow(g);
    g.fillStyle(0xf5f5f5, 1);
    g.fillCircle(32, 24, 17);
    g.fillRect(15, 24, 34, 20);
    for (const x of [20.5, 32, 43.5]) g.fillCircle(x, 44, 5.7);
    g.lineStyle(2, 0xb0bec5, 1);
    g.strokeCircle(32, 24, 17);
    g.fillStyle(0x263238, 1);
    g.fillEllipse(26, 22, 6, 9);
    g.fillEllipse(38, 22, 6, 9);
    g.fillCircle(32, 33, 3.5);
    g.fillStyle(0xf8bbd0, 0.9);
    g.fillCircle(21, 29, 3);
    g.fillCircle(43, 29, 3);
  },
  // A blue tuk-tuk.
  'night-market': (g) => {
    shadow(g);
    g.fillStyle(0x0d47a1, 1);
    g.fillRoundedRect(8, 12, 46, 10, 4);
    g.lineStyle(3, 0x0d47a1, 1);
    g.lineBetween(12, 20, 12, 30);
    g.lineBetween(50, 20, 50, 30);
    g.fillStyle(0x1e88e5, 1);
    g.fillRoundedRect(8, 28, 48, 18, 6);
    g.fillStyle(0xbbdefb, 1);
    g.fillRect(40, 22, 12, 8);
    g.fillStyle(0xfdd835, 1);
    g.fillRect(8, 34, 48, 3);
    g.fillStyle(0x212121, 1);
    g.fillCircle(18, 48, 7);
    g.fillCircle(46, 48, 7);
    g.fillStyle(0x9e9e9e, 1);
    g.fillCircle(18, 48, 2.5);
    g.fillCircle(46, 48, 2.5);
    g.fillStyle(0xfff59d, 1);
    g.fillCircle(56, 38, 3.5);
  },
};

const GOALS: Record<MazeThemeId, (g: Phaser.GameObjects.Graphics) => void> = {
  // A striped beach umbrella seen from above.
  beach: (u) => {
    u.fillStyle(0x000000, 0.2);
    u.fillCircle(35, 36, 26);
    const wedges = 8;
    for (let i = 0; i < wedges; i++) {
      u.fillStyle(i % 2 === 0 ? 0xe53935 : 0xffffff, 1);
      u.slice(32, 32, 27, (i * Math.PI * 2) / wedges, ((i + 1) * Math.PI * 2) / wedges, false);
      u.fillPath();
    }
    u.lineStyle(2, 0xb71c1c, 1);
    u.strokeCircle(32, 32, 27);
    u.fillStyle(0xffd54f, 1);
    u.fillCircle(32, 32, 5);
    u.lineStyle(1.5, 0x8d6e00, 1);
    u.strokeCircle(32, 32, 5);
  },
  // A bunch of bananas.
  jungle: (g) => {
    shadow(g);
    for (const [cx, cy] of [[14, 18], [20, 12], [26, 8]]) {
      g.lineStyle(10, 0xf9a825, 1);
      g.beginPath();
      g.arc(cx, cy, 30, Math.PI * 0.12, Math.PI * 0.62);
      g.strokePath();
      g.lineStyle(4, 0xfff176, 1);
      g.beginPath();
      g.arc(cx, cy, 28, Math.PI * 0.16, Math.PI * 0.56);
      g.strokePath();
    }
    g.fillStyle(0x6d4c41, 1);
    g.fillRoundedRect(36, 12, 10, 10, 3);
  },
  // A golden temple bell.
  temple: (g) => {
    shadow(g);
    g.lineStyle(3, 0xb8860b, 1);
    g.strokeCircle(32, 8, 4);
    g.fillStyle(0xffc107, 1);
    g.fillCircle(32, 26, 15);
    g.fillRect(17, 26, 30, 14);
    g.fillStyle(0xffa000, 1);
    g.fillRoundedRect(11, 38, 42, 7, 3);
    g.fillStyle(0x8d6e00, 1);
    g.fillCircle(32, 49, 4);
    g.fillStyle(0xfff8e1, 0.75);
    g.fillEllipse(25, 24, 6, 14);
  },
  // Mango sticky rice on a plate.
  'night-market': (g) => {
    shadow(g);
    g.fillStyle(0xe0e0e0, 1);
    g.fillEllipse(32, 42, 58, 22);
    g.fillStyle(0xffffff, 1);
    g.fillEllipse(32, 40, 52, 18);
    g.fillStyle(0xf5f2e6, 1);
    g.fillCircle(22, 34, 9);
    g.fillCircle(30, 31, 10);
    g.fillStyle(0xffca28, 1);
    g.fillEllipse(42, 32, 24, 12);
    g.fillStyle(0xffb300, 1);
    g.fillEllipse(44, 27, 20, 9);
    g.fillStyle(0xfffde7, 1);
    for (const [x, y] of [[20, 30], [26, 28], [30, 34]]) g.fillCircle(x, y, 2);
    g.fillStyle(0x5d4037, 1);
    for (const [x, y] of [[23, 36], [28, 33], [33, 29]]) g.fillCircle(x, y, 0.9);
  },
};
