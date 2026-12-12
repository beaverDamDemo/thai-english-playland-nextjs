// Letter Crane: the backgrounds. Each build gets one at random, so every visit looks a
// little different. Everything is drawn in code into one container that the scene throws
// away when the next build starts.
import * as Phaser from 'phaser';
import { shade } from './buildArt';

export type ThemeId = 'city' | 'beach' | 'night' | 'fields' | 'moon' | 'snow';

export const THEME_IDS: ThemeId[] = ['city', 'beach', 'night', 'fields', 'moon', 'snow'];

export type Theme = {
  /** Crane paint: main colour and the dark outline. */
  crane: number;
  craneDark: number;
  /** Ground colour, for the dust when a piece lands. */
  ground: number;
  /** A dark scene: the finale uses brighter fireworks and the build lights up. */
  night: boolean;
};

export const THEMES: Record<ThemeId, Theme> = {
  city: { crane: 0xf6b619, craneDark: 0x6b4700, ground: 0xc98f58, night: false },
  beach: { crane: 0xff6b35, craneDark: 0x7a2a0c, ground: 0xf3d39a, night: false },
  night: { crane: 0xff4fa3, craneDark: 0x5c1240, ground: 0x3a3d45, night: true },
  fields: { crane: 0xe63946, craneDark: 0x6d0f16, ground: 0x6cbf4f, night: false },
  moon: { crane: 0xe8ecf2, craneDark: 0x4a5568, ground: 0xa3a3ad, night: true },
  snow: { crane: 0xd62828, craneDark: 0x5e0b0b, ground: 0xf4f9ff, night: false },
};

/** A different background from the last one. */
export function pickTheme(last: ThemeId | null, random: () => number = Math.random): ThemeId {
  const pool = THEME_IDS.filter((id) => id !== last);
  return pool[Math.floor(random() * pool.length)] ?? 'city';
}

type Area = { W: number; H: number; groundY: number };

/** Small deterministic random numbers, so a background looks the same every time. */
export function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  };
}

class Painter {
  constructor(
    readonly scene: Phaser.Scene,
    readonly layer: Phaser.GameObjects.Container,
    readonly area: Area,
  ) {}

  graphics(): Phaser.GameObjects.Graphics {
    const g = this.scene.add.graphics();
    this.layer.add(g);
    return g;
  }

  sky(top: number, bottom: number): Phaser.GameObjects.Graphics {
    const { W, groundY } = this.area;
    const g = this.graphics();
    const from = Phaser.Display.Color.ValueToColor(top);
    const to = Phaser.Display.Color.ValueToColor(bottom);
    const bands = 32;
    for (let index = 0; index < bands; index += 1) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(from, to, bands - 1, index);
      g.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      g.fillRect(0, (groundY / bands) * index, W, groundY / bands + 1);
    }
    return g;
  }

  ground(color: number, speckles: number[], seed: number): Phaser.GameObjects.Graphics {
    const { W, H, groundY } = this.area;
    const g = this.graphics();
    g.fillStyle(color, 1);
    g.fillRect(0, groundY, W, H - groundY);
    g.fillStyle(shade(color, -0.12), 1);
    g.fillRect(0, groundY, W, 6);
    const random = seeded(seed);
    for (let index = 0; index < 60; index += 1) {
      g.fillStyle(speckles[index % speckles.length], 0.8);
      g.fillEllipse(random() * W, groundY + 12 + random() * (H - groundY - 16), 4 + random() * 10, 3);
    }
    return g;
  }

  sun(x: number, y: number, radius: number, color: number, glow: number): void {
    const g = this.graphics();
    [2.2, 1.7, 1.3].forEach((scale, index) => {
      g.fillStyle(glow, [0.15, 0.25, 0.5][index]);
      g.fillCircle(x, y, radius * scale);
    });
    g.fillStyle(color, 1);
    g.fillCircle(x, y, radius);
  }

  clouds(count: number, seed: number, color = 0xffffff, alpha = 0.85): void {
    const { W, groundY } = this.area;
    const random = seeded(seed);
    for (let index = 0; index < count; index += 1) {
      const cloud = this.graphics();
      const width = 70 + random() * 60;
      cloud.fillStyle(color, alpha);
      cloud.fillEllipse(0, 0, width, 26);
      cloud.fillCircle(-width * 0.18, -10, 18);
      cloud.fillCircle(width * 0.12, -14, 22);
      cloud.x = random() * W;
      cloud.y = 40 + random() * groundY * 0.3;
      const speed = 6 + random() * 6;
      const drift = () => {
        this.scene.tweens.add({
          targets: cloud,
          x: W + 150,
          duration: ((W + 150 - cloud.x) / speed) * 1000,
          onComplete: () => {
            if (!cloud.active) return;
            cloud.x = -150;
            drift();
          },
        });
      };
      drift();
    }
  }

  stars(count: number, seed: number, maxY: number): void {
    const { W } = this.area;
    const random = seeded(seed);
    const still = this.graphics();
    for (let index = 0; index < count; index += 1) {
      const x = random() * W;
      const y = random() * maxY;
      const r = 0.8 + random() * 1.6;
      if (index % 5 === 0) {
        // A few stars twinkle.
        const star = this.graphics();
        star.fillStyle(0xffffff, 1);
        star.fillCircle(0, 0, r + 0.6);
        star.setPosition(x, y);
        this.scene.tweens.add({
          targets: star,
          alpha: 0.2,
          duration: 700 + random() * 900,
          yoyo: true,
          repeat: -1,
          delay: random() * 1500,
        });
      } else {
        still.fillStyle(0xffffff, 0.5 + random() * 0.5);
        still.fillCircle(x, y, r);
      }
    }
  }

  palm(x: number, baseY: number, height: number, lean: number, trunk: number, leaf: number): void {
    const g = this.graphics();
    const topX = x + lean;
    const topY = baseY - height;
    g.lineStyle(10, trunk, 1);
    g.beginPath();
    g.moveTo(x, baseY);
    g.lineTo(x + lean * 0.4, baseY - height * 0.5);
    g.lineTo(topX, topY);
    g.strokePath();
    g.fillStyle(leaf, 1);
    [-2.6, -2.0, -1.2, -0.5, 0.2].forEach((angle) => {
      const ex = topX + Math.cos(angle) * 60;
      const ey = topY + Math.sin(angle) * 34 + 20;
      g.fillTriangle(topX, topY - 4, topX, topY + 6, ex, ey);
      g.fillEllipse((topX + ex) / 2, (topY + ey) / 2, 46, 12);
    });
    g.fillStyle(shade(trunk, -0.2), 1);
    g.fillCircle(topX - 6, topY + 6, 6);
    g.fillCircle(topX + 5, topY + 8, 6);
  }

  mountains(baseY: number, color: number, peaks: number[][], snow?: number): void {
    const g = this.graphics();
    peaks.forEach(([x, width, height]) => {
      g.fillStyle(color, 1);
      g.fillTriangle(x - width / 2, baseY, x + width / 2, baseY, x, baseY - height);
      if (snow !== undefined) {
        const cap = 0.3;
        g.fillStyle(snow, 1);
        g.fillTriangle(
          x - (width / 2) * cap, baseY - height * (1 - cap),
          x + (width / 2) * cap, baseY - height * (1 - cap),
          x, baseY - height,
        );
      }
    });
  }
}

function city(p: Painter): void {
  const { W, groundY } = p.area;
  p.sky(0x7cc6ee, 0xffe6bf);
  p.sun(W * 0.86, groundY * 0.18, 30, 0xffd75e, 0xfff4c2);
  p.clouds(4, 11);
  // Faraway city: pale towers and a tiered temple prang on the horizon.
  const far = p.graphics();
  const random = seeded(3);
  const horizon = groundY - 30;
  far.fillStyle(0xcadde9, 1);
  for (let x = -10; x < W + 10; ) {
    const width = 24 + random() * 40;
    const height = 30 + random() * (groundY * 0.22);
    far.fillRect(x, horizon - height, width, height + 30);
    if (random() < 0.2) far.fillRect(x + width / 2 - 1.5, horizon - height - 14, 3, 14);
    x += width + 6 + random() * 22;
  }
  const prangX = W * 0.42;
  far.fillStyle(0xb8d0df, 1);
  far.fillRect(prangX - 54, horizon - 12, 108, 12);
  for (let tier = 0; tier < 7; tier += 1) {
    const width = 56 - tier * 7;
    far.fillRoundedRect(prangX - width / 2, horizon - 28 - tier * 15, width, 17, 6);
  }
  far.fillTriangle(prangX - 9, horizon - 124, prangX + 9, horizon - 124, prangX, horizon - 156);
  // Site hoarding.
  const fence = p.graphics();
  const fenceTop = groundY - 34;
  for (let x = 0, index = 0; x < W; x += 64, index += 1) {
    fence.fillStyle(index % 2 ? 0x2d6fb3 : 0x3a80c4, 1);
    fence.fillRect(x, fenceTop, 64, 34);
    fence.fillStyle(0xffffff, 0.85);
    fence.fillRect(x, fenceTop + 12, 64, 5);
  }
  p.ground(0xc98f58, [0xb07440, 0xd9a671], 5);
}

function beach(p: Painter): void {
  const { W, groundY } = p.area;
  const seaTop = groundY - 70;
  p.sky(0xff7e6b, 0xffd59e);
  p.sun(W * 0.62, seaTop - 10, 56, 0xfff1a8, 0xffe08a);
  p.clouds(3, 21, 0xffd1c1, 0.75);
  const sea = p.graphics();
  sea.fillStyle(0x2e86c1, 1);
  sea.fillRect(0, seaTop, W, groundY - seaTop);
  sea.fillStyle(0x5aa9dc, 1);
  sea.fillRect(0, seaTop, W, 8);
  // The sun's reflection on the water.
  [
    [0, 120], [14, 90], [28, 70], [42, 50], [56, 30],
  ].forEach(([dy, width]) => {
    sea.fillStyle(0xffe9a8, 0.7);
    sea.fillRoundedRect(W * 0.62 - width / 2, seaTop + 10 + dy, width, 5, 2);
  });
  // A little boat far away and some seagulls.
  sea.fillStyle(0x7a4a2a, 1);
  sea.fillTriangle(W * 0.2 - 30, seaTop + 14, W * 0.2 + 30, seaTop + 14, W * 0.2 + 20, seaTop + 24);
  sea.fillStyle(0xfff6e0, 1);
  sea.fillTriangle(W * 0.2, seaTop + 12, W * 0.2, seaTop - 26, W * 0.2 + 22, seaTop + 10);
  const birds = p.graphics();
  birds.lineStyle(3, 0x7a3b2e, 0.8);
  [[W * 0.3, groundY * 0.2], [W * 0.36, groundY * 0.26], [W * 0.75, groundY * 0.14]].forEach(([x, y]) => {
    birds.beginPath();
    birds.moveTo(x - 12, y - 6);
    birds.lineTo(x, y);
    birds.lineTo(x + 12, y - 6);
    birds.strokePath();
  });
  p.palm(W * 0.02, groundY + 4, groundY * 0.42, 40, 0x8a5a2b, 0x2f9e5b);
  p.palm(W * 0.98, groundY + 4, groundY * 0.5, -50, 0x8a5a2b, 0x2a8a50);
  p.ground(0xf3d39a, [0xe0b877, 0xfff0c9, 0xff9fb0], 9);
}

function night(p: Painter): void {
  const { W, groundY } = p.area;
  p.sky(0x0b1d3a, 0x3b2d6b);
  p.stars(70, 31, groundY * 0.6);
  const moon = p.graphics();
  moon.fillStyle(0xfff4c2, 0.15);
  moon.fillCircle(W * 0.84, groundY * 0.17, 54);
  moon.fillStyle(0xfff4c2, 1);
  moon.fillCircle(W * 0.84, groundY * 0.17, 34);
  moon.fillStyle(0xeadca0, 1);
  moon.fillCircle(W * 0.84 - 10, groundY * 0.17 - 6, 7);
  moon.fillCircle(W * 0.84 + 12, groundY * 0.17 + 10, 5);
  // Towers with lit windows.
  const towers = p.graphics();
  const random = seeded(7);
  const horizon = groundY - 10;
  for (let x = -10; x < W + 10; ) {
    const width = 40 + random() * 50;
    const height = 70 + random() * groundY * 0.35;
    towers.fillStyle(random() < 0.5 ? 0x1c2541 : 0x232d52, 1);
    towers.fillRect(x, horizon - height, width, height + 10);
    for (let wy = horizon - height + 10; wy < horizon - 12; wy += 16) {
      for (let wx = x + 6; wx < x + width - 10; wx += 13) {
        if (random() < 0.45) {
          towers.fillStyle(random() < 0.8 ? 0xffd166 : 0x7fdbff, 0.9);
          towers.fillRect(wx, wy, 6, 8);
        }
      }
    }
    x += width + 4 + random() * 10;
  }
  // Neon signs that pulse.
  [
    [W * 0.18, groundY * 0.55, 0xff4fa3],
    [W * 0.5, groundY * 0.48, 0x3ef2e0],
    [W * 0.7, groundY * 0.6, 0xffe14f],
  ].forEach(([x, y, color], index) => {
    const sign = p.graphics();
    sign.lineStyle(10, color, 0.25);
    sign.strokeRoundedRect(-34, -14, 68, 28, 10);
    sign.lineStyle(3, color, 1);
    sign.strokeRoundedRect(-34, -14, 68, 28, 10);
    sign.fillStyle(color, 1);
    sign.fillCircle(-16, 0, 5);
    sign.fillCircle(0, 0, 5);
    sign.fillCircle(16, 0, 5);
    sign.setPosition(x, y);
    p.scene.tweens.add({ targets: sign, alpha: 0.55, duration: 600 + index * 230, yoyo: true, repeat: -1 });
  });
  const road = p.ground(0x3a3d45, [0x2c2f36, 0x4a4e58], 13);
  road.fillStyle(0xffd166, 0.9);
  for (let x = 10; x < W; x += 70) road.fillRect(x, (groundY + p.area.H) / 2 - 2, 36, 5);
}

function fields(p: Painter): void {
  const { W, groundY } = p.area;
  p.sky(0x8fd8ff, 0xeafaff);
  p.sun(W * 0.14, groundY * 0.18, 28, 0xffe066, 0xfff7c2);
  p.clouds(4, 41);
  const horizon = groundY - 40;
  p.mountains(horizon + 10, 0x9cc7c0, [[W * 0.2, 360, 170], [W * 0.55, 420, 210], [W * 0.9, 380, 160]]);
  p.mountains(horizon + 20, 0x6fae8d, [[W * 0.05, 300, 110], [W * 0.4, 340, 130], [W * 0.75, 320, 120]]);
  // Rice terraces in stripes of green.
  const terraces = p.graphics();
  const greens = [0x8fd16a, 0x7cc35a, 0xa5dc7a, 0x6db14d];
  for (let row = 0; row < 4; row += 1) {
    terraces.fillStyle(greens[row], 1);
    terraces.fillRect(0, horizon - 4 + row * 11, W, 12);
    terraces.fillStyle(0xd7f0b8, 0.6);
    terraces.fillRect(0, horizon - 4 + row * 11, W, 2);
  }
  // A small house on stilts.
  const hut = p.graphics();
  const hx = W * 0.3;
  hut.fillStyle(0x8a5a2b, 1);
  hut.fillRect(hx - 24, horizon - 4, 4, 22);
  hut.fillRect(hx + 20, horizon - 4, 4, 22);
  hut.fillStyle(0xc68b4e, 1);
  hut.fillRect(hx - 26, horizon - 30, 52, 26);
  hut.fillStyle(0x7a4a2a, 1);
  hut.fillTriangle(hx - 36, horizon - 28, hx + 36, horizon - 28, hx, horizon - 56);
  p.palm(W * 0.06, groundY + 4, groundY * 0.36, 30, 0x8a5a2b, 0x2f9e5b);
  const grass = p.ground(0x6cbf4f, [0x5aa83f, 0x86d36a, 0xffe066], 17);
  grass.fillStyle(0x4f9a36, 1);
  const random = seeded(19);
  for (let index = 0; index < 40; index += 1) {
    const x = random() * W;
    grass.fillTriangle(x - 4, groundY + 2, x + 4, groundY + 2, x + 1, groundY - 8);
  }
}

function moon(p: Painter): void {
  const { W, groundY } = p.area;
  p.sky(0x04050d, 0x1d2147);
  p.stars(90, 53, groundY);
  // The Earth, far away.
  const earth = p.graphics();
  const ex = W * 0.82;
  const ey = groundY * 0.2;
  earth.fillStyle(0x7fc8ff, 0.18);
  earth.fillCircle(ex, ey, 52);
  earth.fillStyle(0x2a6fdb, 1);
  earth.fillCircle(ex, ey, 40);
  earth.fillStyle(0x3fbf6f, 1);
  earth.fillEllipse(ex - 12, ey - 8, 26, 18);
  earth.fillEllipse(ex + 14, ey + 12, 18, 14);
  earth.fillStyle(0xffffff, 0.8);
  earth.fillEllipse(ex + 4, ey - 24, 30, 7);
  // A planet with a ring.
  const planet = p.graphics();
  const px = W * 0.3;
  const py = groundY * 0.45;
  planet.fillStyle(0xf4a259, 1);
  planet.fillCircle(px, py, 22);
  planet.fillStyle(0xd9823b, 1);
  planet.fillRect(px - 21, py - 4, 42, 6);
  planet.lineStyle(4, 0xf7d08a, 1);
  planet.strokeEllipse(px, py, 74, 18);
  // A shooting star now and then.
  const streak = p.graphics();
  streak.lineStyle(3, 0xffffff, 1);
  streak.lineBetween(0, 0, 46, 16);
  streak.setAlpha(0);
  p.scene.tweens.add({
    targets: streak,
    x: { from: W * 0.1, to: W * 0.5 },
    y: { from: groundY * 0.1, to: groundY * 0.24 },
    alpha: { from: 1, to: 0 },
    duration: 900,
    repeat: -1,
    repeatDelay: 4200,
  });
  const ground = p.ground(0xa3a3ad, [0x8c8c96, 0xbcbcc6], 23);
  const random = seeded(29);
  for (let index = 0; index < 10; index += 1) {
    const x = random() * W;
    const y = groundY + 14 + random() * (p.area.H - groundY - 24);
    const width = 20 + random() * 30;
    ground.fillStyle(0x86868f, 1);
    ground.fillEllipse(x, y, width, width * 0.3);
    ground.fillStyle(0xbdbdc6, 1);
    ground.fillEllipse(x, y + 2, width * 0.7, width * 0.18);
  }
  // Grey hills on the horizon.
  p.mountains(groundY + 2, 0x7d7d88, [[W * 0.1, 260, 50], [W * 0.45, 300, 64], [W * 0.85, 260, 44]]);
}

function snow(p: Painter): void {
  const { W, H, groundY } = p.area;
  p.sky(0xa9d6ff, 0xf2f9ff);
  p.clouds(3, 61);
  p.mountains(groundY - 20, 0x8fb3d9, [[W * 0.15, 360, 230], [W * 0.5, 420, 280], [W * 0.88, 380, 220]], 0xffffff);
  p.mountains(groundY - 10, 0xb7cfe8, [[W * 0.3, 300, 130], [W * 0.7, 340, 150]], 0xffffff);
  const pines = p.graphics();
  const random = seeded(67);
  for (let index = 0; index < 9; index += 1) {
    const x = random() * W;
    const size = 26 + random() * 22;
    const base = groundY - 6;
    pines.fillStyle(0x5a3a1a, 1);
    pines.fillRect(x - 3, base - 10, 6, 12);
    pines.fillStyle(0x2e6b4f, 1);
    for (let tier = 0; tier < 3; tier += 1) {
      const w = size * (1 - tier * 0.25);
      const y = base - 8 - tier * size * 0.45;
      pines.fillTriangle(x - w / 2, y, x + w / 2, y, x, y - size * 0.7);
    }
    pines.fillStyle(0xffffff, 1);
    pines.fillTriangle(x - size * 0.18, base - 8 - size * 1.1, x + size * 0.18, base - 8 - size * 1.1, x, base - 8 - size * 1.6);
  }
  const ground = p.ground(0xf4f9ff, [0xd6e6f7, 0xe7f0fb], 71);
  ground.fillStyle(0xdbe8f6, 1);
  for (let x = 0; x < W; x += 90) ground.fillEllipse(x + 40, groundY + 10, 120, 14);
  // Snowflakes drifting down.
  for (let index = 0; index < 34; index += 1) {
    const flake = p.graphics();
    flake.fillStyle(0xffffff, 0.9);
    flake.fillCircle(0, 0, 1.5 + random() * 2.5);
    flake.setPosition(random() * W, random() * H);
    const fall = () => {
      p.scene.tweens.add({
        targets: flake,
        y: H + 10,
        x: flake.x + (random() - 0.5) * 80,
        duration: ((H + 10 - flake.y) / (30 + random() * 40)) * 1000,
        onComplete: () => {
          if (!flake.active) return;
          flake.setPosition(random() * W, -10);
          fall();
        },
      });
    };
    fall();
  }
}

const PAINTERS: Record<ThemeId, (p: Painter) => void> = { city, beach, night, fields, moon, snow };

/** Paints a background into the layer (which should be empty). */
export function paintTheme(scene: Phaser.Scene, layer: Phaser.GameObjects.Container, theme: ThemeId, area: Area): void {
  PAINTERS[theme](new Painter(scene, layer, area));
}
