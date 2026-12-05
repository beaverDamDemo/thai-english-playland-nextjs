import * as Phaser from 'phaser';

export interface MazeSceneConfig {
  sceneKey: string;
  backgroundColor: string;
  defaultThemeColor: string;
  tile?: string;
  columns?: number;
  /** 'beach': sandbars across the sea, crabs and a beach umbrella, all drawn in code. */
  theme?: 'beach';
}

export class BaseMazeScene extends Phaser.Scene {
  // Common fields
  gridX!: number;
  gridY!: number;
  goalX!: number;
  goalY!: number;
  tileSize!: number;
  walkSpeed!: number;
  movesRemaining!: number;
  maxMoves!: number;
  onNoMoves!: () => void;
  onWin!: () => void;
  addMoreMoves!: (moves: number) => void;

  maze!: number[][];
  player!: Phaser.GameObjects.Sprite;
  goal!: Phaser.GameObjects.Sprite;
  winText!: Phaser.GameObjects.Text;
  movesText!: Phaser.GameObjects.Text;

  enemies!: Phaser.Physics.Arcade.Group;
  bullets!: Phaser.Physics.Arcade.Group;

  fireBtn!: Phaser.GameObjects.Text;
  upBtn!: Phaser.GameObjects.Container;
  downBtn!: Phaser.GameObjects.Container;
  leftBtn!: Phaser.GameObjects.Container;
  rightBtn!: Phaser.GameObjects.Container;

  moving!: boolean;
  playerTween!: Phaser.Tweens.Tween | null;
  lastDir!: { dx: number; dy: number; };
  cursors!: Phaser.Types.Input.Keyboard.CursorKeys;
  wKey!: Phaser.Input.Keyboard.Key;
  aKey!: Phaser.Input.Keyboard.Key;
  sKey!: Phaser.Input.Keyboard.Key;
  dKey!: Phaser.Input.Keyboard.Key;

  protected config: MazeSceneConfig;

  constructor(config: MazeSceneConfig) {
    super(config.sceneKey);
    this.config = config;
  }

  preload() {
    this.load.spritesheet(
      'avatar',
      '/assets/maze/dude.png',
      {
        frameWidth: 32,
        frameHeight: 48,
      },
    );
    if (this.config.theme !== 'beach') {
      this.load.image('goal', '/assets/maze/star.png');
      this.load.image('wall', this.config.tile || '/assets/maze/block.png');
      this.load.image('enemy', '/assets/tinified/little-menace.png');
    }
    this.load.image(
      'bullet',
      '/assets/maze/bullet.png',
    );
  }

  create() {
    const rows = 21;
    const cols = this.config.columns || 21;
    const gameWidth = Number(this.sys.game.config.width);
    this.tileSize = gameWidth / cols;
    this.walkSpeed = 70;

    // Get maxMoves from registry (set by React component)
    this.maxMoves = this.registry.get('maxMoves') ?? 5;
    this.movesRemaining = this.maxMoves;
    this.onNoMoves = this.registry.get('onNoMoves') || (() => { });
    this.onWin = this.registry.get('onWin') || (() => { });
    this.addMoreMoves =
      this.registry.get('addMoreMoves') || (() => { });
    const themeColor = this.registry.get('themeColor') || this.config.defaultThemeColor;

    this.cameras.main.setBackgroundColor(this.config.backgroundColor);
    this.maze = this.generateMaze(rows, cols);

    // Allow subclasses to modify maze
    this.customizeMaze(this.maze, rows, cols);

    const beach = this.config.theme === 'beach';
    if (beach) {
      this.cameras.main.setBackgroundColor('#f2d9a2');
      this.drawBeach(rows, cols);
      this.makeBeachTextures();
    } else {
      // Walls
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          if (this.maze[y][x] === 1) {
            this.add
              .image(x * this.tileSize, y * this.tileSize, 'wall')
              .setOrigin(0)
              .setDisplaySize(this.tileSize, this.tileSize);
          }
        }
      }
    }

    // Player
    this.gridX = 1;
    this.gridY = 1;
    this.goalX = cols - 2;
    this.goalY = rows - 2;
    this.player = this.add
      .sprite(
        this.gridX * this.tileSize,
        this.gridY * this.tileSize,
        'avatar',
        4,
      )
      .setOrigin(0)
      .setDisplaySize(this.tileSize, this.tileSize);

    // Goal
    this.goal = this.add
      .sprite(this.goalX * this.tileSize, this.goalY * this.tileSize, 'goal')
      .setOrigin(0)
      .setDisplaySize(this.tileSize, this.tileSize);
    if (beach) {
      // Centre the umbrella so it can pulse in place.
      this.goal
        .setOrigin(0.5)
        .setPosition((this.goalX + 0.5) * this.tileSize, (this.goalY + 0.5) * this.tileSize);
      this.tweens.add({
        targets: this.goal,
        scaleX: this.goal.scaleX * 1.15,
        scaleY: this.goal.scaleY * 1.15,
        duration: 700,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.InOut',
      });
    }

    this.winText = this.add
      .text(100, 200, 'YOU WIN!', { fontSize: '32px', color: '#fff' })
      .setVisible(false);

    // Display moves remaining
    this.movesText = this.add
      .text(
        beach ? 6 : 10,
        beach ? 5 : 10,
        `Moves: ${this.movesRemaining}/${this.maxMoves}`,
        beach
          ? {
            fontFamily: 'Arial, sans-serif',
            fontSize: '16px',
            fontStyle: 'bold',
            color: '#ffffff',
            backgroundColor: 'rgba(8, 72, 102, 0.85)',
            padding: { x: 8, y: 3 },
          }
          : { fontSize: '18px', color: '#fff' },
      )
      .setOrigin(0)
      .setDepth(10);

    // Animations
    this.anims.create({
      key: 'left',
      frames: this.anims.generateFrameNumbers('avatar', { start: 0, end: 3 }),
      frameRate: 10,
      repeat: -1,
    });
    this.anims.create({
      key: 'right',
      frames: this.anims.generateFrameNumbers('avatar', { start: 5, end: 8 }),
      frameRate: 10,
      repeat: -1,
    });

    this.moving = false;
    this.playerTween = null;
    this.lastDir = { dx: 1, dy: 0 };

    // Enemies
    this.enemies = this.physics.add.group();
    for (let i = 0; i < 5; i++) {
      const ex = Phaser.Math.Between(2, cols - 3);
      const ey = Phaser.Math.Between(2, rows - 3);
      if (this.maze[ey][ex] === 0 && !(ex === 1 && ey === 1)) {
        const enemy = this.enemies
          .create(ex * this.tileSize, ey * this.tileSize, 'enemy')
          .setOrigin(0)
          .setDisplaySize(this.tileSize, this.tileSize) as Phaser.GameObjects.Sprite & { gridX?: number; gridY?: number; };
        enemy.gridX = ex;
        enemy.gridY = ey;
      }
    }

    // Bullets
    this.bullets = this.physics.add.group();
    this.physics.add.overlap(
      this.bullets,
      this.enemies,
      (bulletObj, enemyObj) => {
        const bulletGO = bulletObj as Phaser.GameObjects.Sprite;
        const enemyGO = enemyObj as Phaser.GameObjects.Sprite;
        if (!bulletGO.active || !enemyGO.active) return;

        bulletGO.destroy();
        const hitFx = this.add
          .text(
            enemyGO.x + enemyGO.displayWidth / 2,
            enemyGO.y + enemyGO.displayHeight / 2,
            '💥',
            { fontSize: '26px' },
          )
          .setOrigin(0.5)
          .setDepth(1000);
        this.tweens.add({
          targets: hitFx,
          scale: { from: 0.45, to: 1.05 },
          alpha: { from: 1, to: 0 },
          duration: 220,
          ease: 'Cubic.Out',
          onComplete: () => hitFx.destroy(),
        });
        enemyGO.destroy();
      },
    );

    // Mobile controls
    this.createMobileControls(themeColor);

    // Keyboard controls
    this.setupKeyboardControls();
  }

  protected createMobileControls(themeColor: string) {
    const centerX = Number(this.sys.game.config.width) / 2;
    const mazeHeight = 21 * this.tileSize;
    const baseY = mazeHeight + 80;
    const btnSize = 60;

    // Helper to create styled button
    const createButton = (x: number, y: number, direction: 'up' | 'down' | 'left' | 'right') => {
      const container = this.add.container(x, y);
      const bg = this.add.graphics();
      bg.fillStyle(Phaser.Display.Color.HexStringToColor(themeColor).color, 1);
      bg.fillRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
      bg.lineStyle(3, 0xffffff, 0.3);
      bg.strokeRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
      container.add(bg);

      const arrow = this.add.graphics();
      arrow.fillStyle(0xffffff, 1);
      const arrowSize = 20;
      const offset = 8;
      if (direction === 'up') {
        arrow.beginPath();
        arrow.moveTo(0, -offset);
        arrow.lineTo(-arrowSize, -offset + arrowSize);
        arrow.lineTo(arrowSize, -offset + arrowSize);
        arrow.closePath();
        arrow.fillPath();
      } else if (direction === 'down') {
        arrow.beginPath();
        arrow.moveTo(0, offset);
        arrow.lineTo(-arrowSize, offset - arrowSize);
        arrow.lineTo(arrowSize, offset - arrowSize);
        arrow.closePath();
        arrow.fillPath();
      } else if (direction === 'left') {
        arrow.beginPath();
        arrow.moveTo(-offset, 0);
        arrow.lineTo(-offset + arrowSize, -arrowSize);
        arrow.lineTo(-offset + arrowSize, arrowSize);
        arrow.closePath();
        arrow.fillPath();
      } else if (direction === 'right') {
        arrow.beginPath();
        arrow.moveTo(offset, 0);
        arrow.lineTo(offset - arrowSize, -arrowSize);
        arrow.lineTo(offset - arrowSize, arrowSize);
        arrow.closePath();
        arrow.fillPath();
      }
      container.add(arrow);

      container.setSize(btnSize, btnSize);
      container.setInteractive({ useHandCursor: true });
      container.on('pointerdown', () => {
        bg.clear();
        bg.fillStyle(Phaser.Display.Color.ValueToColor(Phaser.Display.Color.HexStringToColor(themeColor).color).darken(30).color, 1);
        bg.fillRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
        bg.lineStyle(3, 0xffffff, 0.3);
        bg.strokeRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
      });
      container.on('pointerup', () => {
        bg.clear();
        bg.fillStyle(Phaser.Display.Color.HexStringToColor(themeColor).color, 1);
        bg.fillRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
        bg.lineStyle(3, 0xffffff, 0.3);
        bg.strokeRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
      });
      container.on('pointerout', () => {
        bg.clear();
        bg.fillStyle(Phaser.Display.Color.HexStringToColor(themeColor).color, 1);
        bg.fillRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
        bg.lineStyle(3, 0xffffff, 0.3);
        bg.strokeRoundedRect(-btnSize / 2, -btnSize / 2, btnSize, btnSize, 12);
      });

      return container;
    };

    this.fireBtn = this.add
      .text(centerX + 150, baseY, '🔥', { fontSize: '64px' })
      .setOrigin(0.5)
      .setInteractive();
    this.fireBtn.on('pointerdown', () => this.fireWeapon());

    this.upBtn = createButton(centerX, baseY - 70, 'up');
    this.downBtn = createButton(centerX, baseY + 70, 'down');
    this.leftBtn = createButton(centerX - 70, baseY, 'left');
    this.rightBtn = createButton(centerX + 70, baseY, 'right');

    this.upBtn.on('pointerdown', () =>
      this.autoWalk({ dx: 0, dy: -1, anim: 'right' }),
    );
    this.downBtn.on('pointerdown', () =>
      this.autoWalk({ dx: 0, dy: 1, anim: 'left' }),
    );
    this.leftBtn.on('pointerdown', () => this.autoWalk({ dx: -1, dy: 0, anim: 'left' }));
    this.rightBtn.on('pointerdown', () => this.autoWalk({ dx: 1, dy: 0, anim: 'right' }));
  }

  protected setupKeyboardControls() {
    if (this.input.keyboard) {
      this.cursors = this.input.keyboard.createCursorKeys();
    }

    // WASD keys
    this.wKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.W);
    this.aKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.A);
    this.sKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.S);
    this.dKey = this.input.keyboard!.addKey(Phaser.Input.Keyboard.KeyCodes.D);
  }

  update() {
    // Arrow keys
    if (Phaser.Input.Keyboard.JustDown(this.cursors.up)) {
      this.autoWalk({ dx: 0, dy: -1, anim: 'right' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.down)) {
      this.autoWalk({ dx: 0, dy: 1, anim: 'left' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.left)) {
      this.autoWalk({ dx: -1, dy: 0, anim: 'left' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.cursors.right)) {
      this.autoWalk({ dx: 1, dy: 0, anim: 'right' });
    }

    // WASD keys
    if (Phaser.Input.Keyboard.JustDown(this.wKey)) {
      this.autoWalk({ dx: 0, dy: -1, anim: 'right' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.sKey)) {
      this.autoWalk({ dx: 0, dy: 1, anim: 'left' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.aKey)) {
      this.autoWalk({ dx: -1, dy: 0, anim: 'left' });
    }
    if (Phaser.Input.Keyboard.JustDown(this.dKey)) {
      this.autoWalk({ dx: 1, dy: 0, anim: 'right' });
    }
  }

  fireWeapon() {
    const bulletOffset = this.tileSize / 4;
    const bullet = this.bullets
      .create(
        this.player.x + this.tileSize / 2 - bulletOffset,
        this.player.y + this.tileSize / 2 - bulletOffset,
        'bullet',
      )
      .setOrigin(0)
      .setDisplaySize(this.tileSize / 2, this.tileSize / 2);
    (bullet.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    (bullet.body as Phaser.Physics.Arcade.Body).setSize(
      this.tileSize / 2,
      this.tileSize / 2,
      true,
    );
    this.physics.velocityFromRotation(
      Phaser.Math.Angle.Between(0, 0, this.lastDir.dx, this.lastDir.dy),
      200,
      (bullet as Phaser.GameObjects.GameObject & { body: Phaser.Physics.Arcade.Body; }).body.velocity,
    );
  }

  autoWalk(dir: { dx: number; dy: number; anim: string; }) {
    if (this.moving) return;

    // Check if player has moves remaining
    if (this.movesRemaining <= 0) {
      this.onNoMoves();
      return;
    }

    this.moving = true;
    this.lastDir = dir;

    if (this.playerTween && this.playerTween.isPlaying()) {
      this.playerTween.stop();
      this.playerTween = null;
      this.player.anims.stop();
    }

    let x = this.gridX,
      y = this.gridY,
      steps = 0;
    while (true) {
      const nx = x + dir.dx,
        ny = y + dir.dy;
      if (!this.isPath(nx, ny)) break;
      if (
        this.enemies
          .getChildren()
          .some((e: Phaser.GameObjects.GameObject & { gridX?: number; gridY?: number; }) => e.gridX === nx && e.gridY === ny)
      )
        break;

      x = nx;
      y = ny;
      steps++;
      if (x === this.goalX && y === this.goalY) break;
      if (this.degree(x, y) !== 2) break;
    }

    if (steps === 0) {
      this.moving = false;
      return;
    }

    this.player.anims.play(dir.anim, true);
    const duration = Math.max(1, this.walkSpeed * steps);

    this.playerTween = this.tweens.add({
      targets: this.player,
      x: x * this.tileSize,
      y: y * this.tileSize,
      duration,
      ease: 'Linear',
      onComplete: () => {
        this.gridX = x;
        this.gridY = y;
        this.player.setPosition(
          this.gridX * this.tileSize,
          this.gridY * this.tileSize,
        );
        this.player.anims.stop();
        this.player.setFrame(4);
        this.moving = false;
        this.playerTween = null;

        // Consume one move
        this.movesRemaining--;
        this.movesText.setText(
          `Moves: ${this.movesRemaining}/${this.maxMoves}`,
        );

        const reachedGoal = this.gridX === this.goalX && this.gridY === this.goalY;
        if (reachedGoal) {
          this.winText.setVisible(true);
          this.onWin();
        }
        if (!reachedGoal && this.movesRemaining <= 0) {
          this.onNoMoves();
        }
      },
    });
  }

  isPath(x: number, y: number) {
    return (
      y >= 0 &&
      y < this.maze.length &&
      x >= 0 &&
      x < this.maze[0].length &&
      this.maze[y][x] === 0
    );
  }

  degree(x: number, y: number) {
    const dirs = [
      { dx: 0, dy: -1 },
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
    ];
    let count = 0;
    for (const d of dirs) if (this.isPath(x + d.dx, y + d.dy)) count++;
    return count;
  }

  addMoreMovesToScene(newMoves: number) {
    this.movesRemaining += newMoves;
    this.maxMoves += newMoves;
    this.movesText.setText(`Moves: ${this.movesRemaining}/${this.maxMoves}`);
  }

  /** Beach theme: the maze walls are open sea and the paths are sandbars with a foamy edge. */
  protected drawBeach(rows: number, cols: number) {
    const t = this.tileSize;
    const width = cols * t;
    const height = rows * t;
    const isWall = (x: number, y: number) => this.maze[y]?.[x] !== 0;
    const sea = this.add.graphics();

    // Sea, a little deeper toward the bottom.
    const shallow = Phaser.Display.Color.ValueToColor(0x46c4e0);
    const deep = Phaser.Display.Color.ValueToColor(0x1683b3);
    const bands = 14;
    for (let i = 0; i < bands; i++) {
      const c = Phaser.Display.Color.Interpolate.ColorWithColor(shallow, deep, bands - 1, i);
      sea.fillStyle(Phaser.Display.Color.GetColor(c.r, c.g, c.b), 1);
      sea.fillRect(0, (i * height) / bands, width, height / bands + 1);
    }

    // Rocks poking out of the water, away from the start and the goal.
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
    const sand = this.add.graphics();
    const forPaths = (draw: (x: number, y: number) => void) => {
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (!isWall(x, y)) draw(x, y);
    };
    // Each layer: a rounded square per cell, plus a bridge to the next cell so the joins
    // stay straight and only the outer corners are rounded.
    const layer = (grow: number, radius: number, color: number, alpha: number) => {
      sand.fillStyle(color, alpha);
      forPaths((x, y) => {
        sand.fillRoundedRect(x * t - grow, y * t - grow, t + grow * 2, t + grow * 2, radius);
        if (!isWall(x + 1, y)) sand.fillRect(x * t + t / 2, y * t - grow, t, t + grow * 2);
        if (!isWall(x, y + 1)) sand.fillRect(x * t - grow, y * t + t / 2, t + grow * 2, t);
      });
    };
    layer(4, 9, 0xeefbff, 1);
    layer(1.5, 6, 0xcfa965, 1);
    layer(-1, 4, 0xf4dfaa, 1);

    // Grains of sand and the odd shell.
    forPaths((x, y) => {
      for (let i = 0; i < 4; i++) {
        sand.fillStyle(0xd9bd82, 0.9);
        sand.fillCircle(x * t + 3 + Math.random() * (t - 6), y * t + 3 + Math.random() * (t - 6), 1);
      }
      const nearEnds = (x <= 2 && y <= 2) || (x >= cols - 3 && y >= rows - 3);
      if (!nearEnds && Math.random() < 0.07) {
        const sx = x * t + t * (0.3 + Math.random() * 0.4);
        const sy = y * t + t * (0.3 + Math.random() * 0.4);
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
    const ripples = this.add.graphics();
    ripples.lineStyle(2, 0xffffff, 1);
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (!isWall(x, y) || Math.random() > 0.3) continue;
        const wx = x * t + t * (0.25 + Math.random() * 0.3);
        const wy = y * t + t * (0.35 + Math.random() * 0.4);
        const r = t * 0.14;
        ripples.beginPath();
        ripples.arc(wx, wy, r, Math.PI * 1.15, Math.PI * 1.85);
        ripples.strokePath();
        ripples.beginPath();
        ripples.arc(wx + r * 1.6, wy, r, Math.PI * 1.15, Math.PI * 1.85);
        ripples.strokePath();
      }
    }
    ripples.setAlpha(0.3);
    this.tweens.add({ targets: ripples, alpha: 0.6, duration: 1800, yoyo: true, repeat: -1, ease: 'Sine.InOut' });

    // The beach under the controls, with surf along the edge of the sea.
    const shore = this.add.graphics();
    shore.fillStyle(0xcfa965, 0.55);
    shore.fillRect(0, height + 4, width, 9);
    shore.fillStyle(0xeefbff, 1);
    shore.fillRect(0, height - 2, width, 6);
    for (let x = 0; x < width; x += 14) shore.fillCircle(x + 7, height + 4, 5 + (x % 3));
    shore.fillStyle(0xd9bd82, 0.8);
    const canvasHeight = Number(this.sys.game.config.height);
    for (let i = 0; i < 260; i++) {
      shore.fillCircle(Math.random() * width, height + 12 + Math.random() * (canvasHeight - height - 12), 1.2);
    }
  }

  /** Beach theme: a crab for the enemy and a striped umbrella for the goal. */
  protected makeBeachTextures() {
    if (!this.textures.exists('enemy')) {
      const c = this.make.graphics({ x: 0, y: 0 }, false);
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
      c.generateTexture('enemy', 64, 64);
      c.destroy();
    }
    if (!this.textures.exists('goal')) {
      const u = this.make.graphics({ x: 0, y: 0 }, false);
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
      u.generateTexture('goal', 64, 64);
      u.destroy();
    }
  }

  // Override in subclasses for custom maze modifications
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  protected customizeMaze(_maze: number[][], _rows: number, _cols: number): void {
    // Default: no customization
  }

  generateMaze(rows: number, cols: number) {
    const maze = Array.from({ length: rows }, () => Array(cols).fill(1));
    const stack: { x: number; y: number; }[] = [];
    const start = { x: 1, y: 1 };
    maze[start.y][start.x] = 0;
    stack.push(start);

    const dirs = [
      { dx: 0, dy: -2 },
      { dx: 2, dy: 0 },
      { dx: 0, dy: 2 },
      { dx: -2, dy: 0 },
    ];

    while (stack.length) {
      const cur = stack[stack.length - 1];
      Phaser.Utils.Array.Shuffle(dirs);

      const neighbors = dirs
        .map((d) => ({ x: cur.x + d.dx, y: cur.y + d.dy, dx: d.dx, dy: d.dy }))
        .filter(
          (n) =>
            n.x > 0 &&
            n.x < cols - 1 &&
            n.y > 0 &&
            n.y < rows - 1 &&
            maze[n.y][n.x] === 1,
        );

      if (neighbors.length) {
        const next = neighbors[0];
        maze[next.y][next.x] = 0;
        maze[cur.y + next.dy / 2][cur.x + next.dx / 2] = 0;
        stack.push(next);

        if (neighbors.length > 1 && Math.random() < 0.3) {
          const extra = neighbors[1];
          maze[extra.y][extra.x] = 0;
          maze[cur.y + extra.dy / 2][cur.x + extra.dx / 2] = 0;
        }
      } else {
        stack.pop();
      }
    }

    // Ensure goal position is always a path
    const goalX = cols - 2;
    const goalY = rows - 2;
    maze[goalY][goalX] = 0;

    // Ensure at least one path to goal from a neighboring cell
    const goalNeighbors = [
      { x: goalX - 1, y: goalY },
      { x: goalX + 1, y: goalY },
      { x: goalX, y: goalY - 1 },
      { x: goalX, y: goalY + 1 },
    ];

    let hasPathNeighbor = false;
    for (const neighbor of goalNeighbors) {
      if (
        neighbor.x > 0 &&
        neighbor.x < cols - 1 &&
        neighbor.y > 0 &&
        neighbor.y < rows - 1 &&
        maze[neighbor.y][neighbor.x] === 0
      ) {
        hasPathNeighbor = true;
        break;
      }
    }

    // If no path neighbor found, clear one adjacent cell
    if (!hasPathNeighbor) {
      for (const neighbor of goalNeighbors) {
        if (neighbor.x > 0 && neighbor.x < cols - 1 && neighbor.y > 0 && neighbor.y < rows - 1) {
          maze[neighbor.y][neighbor.x] = 0;
          break;
        }
      }
    }

    return maze;
  }
}
