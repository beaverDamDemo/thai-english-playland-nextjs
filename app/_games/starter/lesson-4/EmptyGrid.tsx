'use client';

import Image from 'next/image';
import MusicToggle from '../../../_components/MusicToggle';
import UnlockToast from '@/app/_games/starter/_components/UnlockToast';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import lessonHeaderStyles from '@/app/_games/starter/lesson-2/ColorsSvgViewer.module.css';
import { pingLessonOpen, recordAnswer } from '@/app/_lib/client/progress';
import { speak } from '@/app/_lib/client/speech';
import { useLessonState } from '@/app/_lib/client/useLessonState';
import { LessonStateLoading, LessonStateSaveError } from '@/app/_games/starter/_components/LessonStateNotice';
import GameStatsFooter from '@/app/_components/GameStatsFooter';
import { STARTER_LESSON_COUNT } from '@/app/_games/curriculum';
import styles from './EmptyGrid.module.css';
import { PIPE_LOOKS, pickPipeLook, type PipeLook } from './pipeLooks';
import { ANIMAL_LEVELS, EXIT_ROWS, ROUNDS_PER_LEVEL, type AnimalRound } from './animals';

type Direction = 'north' | 'east' | 'south' | 'west';
type PipeKind = 'straight' | 'cross' | 'corner';
type PipePiece = { kind: PipeKind; rotation: number };

type PipeTool = {
  id: string;
  label: string;
  description: string;
  piece: PipePiece;
};

const GRID_SIZE = 8;
const CELL_COUNT = GRID_SIZE * GRID_SIZE;
const LEVEL_GRID_SIZES = [5, 6, 7, 7];
// Building time before the water starts, and the time the water then has; more for two-animal levels.
const FLOW_START_DELAY_SECONDS = 5;
const FARM_BUILD_SECONDS = 10;
const ROUND_TIME_LIMIT_SECONDS = 10;
const DUAL_TIME_MULTIPLIER = 3;
// Two-animal levels flow at half speed.
const DUAL_FLOW_SLOWDOWN = 2;

function timeScale(levelIndex: number): number {
  return ANIMAL_LEVELS[levelIndex].dual ? DUAL_TIME_MULTIPLIER : 1;
}

function buildSeconds(levelIndex: number): number {
  return levelIndex === 0
    ? FARM_BUILD_SECONDS
    : FLOW_START_DELAY_SECONDS * timeScale(levelIndex);
}
const FLOW_DURATION_SECONDS = 3.575;
const COMPLETE_FLOW_SPEEDUP = 10;
const PIPE_DRAG_TYPE = 'application/x-playland-pipe';
const DIRECTIONS: Direction[] = ['north', 'east', 'south', 'west'];
const OPPOSITE: Record<Direction, Direction> = {
  north: 'south',
  east: 'west',
  south: 'north',
  west: 'east',
};
const MOVEMENT: Record<Direction, { row: number; column: number }> = {
  north: { row: -1, column: 0 },
  east: { row: 0, column: 1 },
  south: { row: 1, column: 0 },
  west: { row: 0, column: -1 },
};
const SVG_ENDPOINT: Record<Direction, string> = {
  north: '50 0',
  east: '100 50',
  south: '50 100',
  west: '0 50',
};
const PIPE_TOOLS: PipeTool[] = [
  {
    id: 'horizontal',
    label: 'Horizontal',
    description: 'Horizontal straight pipe',
    piece: { kind: 'straight', rotation: 0 },
  },
  {
    id: 'cross',
    label: 'Cross',
    description: 'Four-way cross pipe',
    piece: { kind: 'cross', rotation: 0 },
  },
  {
    id: 'corner-ne',
    label: 'Corner S-W',
    description: 'Corner pipe open south and west',
    piece: { kind: 'corner', rotation: 2 },
  },
];

function getPipeConnections(piece: PipePiece): Direction[] {
  if (piece.kind === 'cross') return DIRECTIONS;
  if (piece.kind === 'straight') {
    return piece.rotation % 2 === 0 ? ['east', 'west'] : ['north', 'south'];
  }

  return [
    DIRECTIONS[piece.rotation % DIRECTIONS.length],
    DIRECTIONS[(piece.rotation + 1) % DIRECTIONS.length],
  ];
}

function parseDraggedPipe(value: string): PipePiece | null {
  const [kind, rotationText] = value.split(':');
  const rotation = Number(rotationText);
  if (!Number.isInteger(rotation) || rotation < 0 || rotation > 3) return null;
  if (kind !== 'straight' && kind !== 'cross' && kind !== 'corner') return null;
  return { kind, rotation };
}

type FlowResult = {
  steps: number[];
  incoming: Array<Direction | null>;
  outgoing: Direction[][];
};

function getFlowSteps(
  pipes: Array<PipePiece | null>,
  startCell: number,
  startCells: number[],
  exitCells: number[],
  obstacleCells: ReadonlySet<number>,
  gridSize: number,
  crossPassesStraight: boolean,
): FlowResult {
  const flowSteps = Array<number>(CELL_COUNT).fill(-1);
  const incoming = Array<Direction | null>(CELL_COUNT).fill(null);
  const outgoing: Direction[][] = Array.from(
    { length: CELL_COUNT },
    () => [],
  );
  const queue = [startCell];
  flowSteps[startCell] = 0;

  const openingsOf = (cell: number): Direction[] =>
    obstacleCells.has(cell)
      ? []
      : startCells.includes(cell)
      ? ['east']
      : exitCells.includes(cell)
        ? ['west']
        : pipes[cell]
          ? getPipeConnections(pipes[cell])
          : [];

  for (let cursor = 0; cursor < queue.length; cursor++) {
    const current = queue[cursor];
    const row = Math.floor(current / gridSize);
    const column = current % gridSize;
    const entered = incoming[current];
    const leaving =
      crossPassesStraight && entered && pipes[current]?.kind === 'cross'
        ? [OPPOSITE[entered]]
        : openingsOf(current);

    for (const direction of leaving) {
      const movement = MOVEMENT[direction];
      const nextRow = row + movement.row;
      const nextColumn = column + movement.column;
      if (
        nextRow < 0 ||
        nextRow >= gridSize ||
        nextColumn < 0 ||
        nextColumn >= gridSize
      ) {
        continue;
      }

      const nextCell = nextRow * gridSize + nextColumn;
      if (
        !obstacleCells.has(nextCell) &&
        !startCells.includes(nextCell) &&
        openingsOf(nextCell).includes(OPPOSITE[direction]) &&
        flowSteps[nextCell] === -1
      ) {
        flowSteps[nextCell] = flowSteps[current] + 1;
        incoming[nextCell] = OPPOSITE[direction];
        outgoing[current].push(direction);
        queue.push(nextCell);
      }
    }
  }

  return { steps: flowSteps, incoming, outgoing };
}

function areExitsReachable(
  obstacleCells: ReadonlySet<number>,
  startCells: number[],
  exitCells: number[],
  gridSize: number,
): boolean {
  // Exits only accept water from the west and are dead ends; starts only open east.
  const reachesAllExits = (start: number): boolean => {
    const reachable = new Set([start]);
    const queue = [start];

    for (let cursor = 0; cursor < queue.length; cursor++) {
      const cell = queue[cursor];
      const row = Math.floor(cell / gridSize);
      const column = cell % gridSize;

      for (const direction of cell === start ? ['east' as const] : DIRECTIONS) {
        const movement = MOVEMENT[direction];
        const nextRow = row + movement.row;
        const nextColumn = column + movement.column;
        if (
          nextRow < 0 ||
          nextRow >= gridSize ||
          nextColumn < 0 ||
          nextColumn >= gridSize
        ) {
          continue;
        }

        const nextCell = nextRow * gridSize + nextColumn;
        if (
          obstacleCells.has(nextCell) ||
          reachable.has(nextCell) ||
          startCells.includes(nextCell)
        ) {
          continue;
        }
        if (exitCells.includes(nextCell)) {
          if (direction === 'east') reachable.add(nextCell);
          continue;
        }
        reachable.add(nextCell);
        queue.push(nextCell);
      }
    }

    return exitCells.every((cell) => reachable.has(cell));
  };

  return startCells.every(reachesAllExits);
}

type RoutedPath = { cells: number[]; headings: Direction[] };

// BFS for one animal's route. Cells in `crossings` (the other route's straight
// cells) may only be crossed straight and perpendicular, where a cross pipe goes.
function findRoute(
  from: number,
  to: number,
  obstacleCells: ReadonlySet<number>,
  startCells: number[],
  exitCells: number[],
  gridSize: number,
  directionOrder: Direction[],
  crossings: ReadonlyMap<number, 'horizontal' | 'vertical'>,
): RoutedPath | null {
  const key = (cell: number, heading: Direction) =>
    cell * 4 + DIRECTIONS.indexOf(heading);
  const parent = new Map<number, number>();
  const queue: Array<{ cell: number; heading: Direction }> = [
    { cell: from, heading: 'east' },
  ];
  parent.set(key(from, 'east'), -1);

  for (let cursor = 0; cursor < queue.length; cursor++) {
    const { cell, heading } = queue[cursor];
    const row = Math.floor(cell / gridSize);
    const column = cell % gridSize;
    const options: Direction[] =
      cell === from ? ['east'] : crossings.has(cell) ? [heading] : directionOrder;

    for (const direction of options) {
      const nextRow = row + MOVEMENT[direction].row;
      const nextColumn = column + MOVEMENT[direction].column;
      if (
        nextRow < 0 ||
        nextRow >= gridSize ||
        nextColumn < 0 ||
        nextColumn >= gridSize
      ) {
        continue;
      }
      const next = nextRow * gridSize + nextColumn;
      const stateKey = key(next, direction);
      if (parent.has(stateKey) || obstacleCells.has(next)) continue;

      if (next === to) {
        if (direction !== 'east') continue;
      } else if (startCells.includes(next) || exitCells.includes(next)) {
        continue;
      }
      const crossing = crossings.get(next);
      if (crossing) {
        const horizontal = direction === 'east' || direction === 'west';
        if (horizontal === (crossing === 'horizontal')) continue;
      }

      parent.set(stateKey, key(cell, heading));
      if (next === to) {
        const cells = [to];
        const headings: Direction[] = [direction];
        let walker = key(cell, heading);
        while (walker !== -1) {
          cells.unshift(Math.floor(walker / 4));
          headings.unshift(DIRECTIONS[walker % 4]);
          walker = parent.get(walker) ?? -1;
        }
        return { cells, headings };
      }
      queue.push({ cell: next, heading: direction });
    }
  }

  return null;
}

// Two animals must reach their own names at the same time. Routes may only share
// cells where one goes straight across the other (a cross pipe).
function areRoutesSolvable(
  obstacleCells: ReadonlySet<number>,
  startCells: number[],
  targets: number[],
  exitCells: number[],
  gridSize: number,
): boolean {
  return solveRoutes(obstacleCells, startCells, targets, exitCells, gridSize) !== null;
}

// One working route per start (indexed like startCells), or null if there is none.
function solveRoutes(
  obstacleCells: ReadonlySet<number>,
  startCells: number[],
  targets: number[],
  exitCells: number[],
  gridSize: number,
): RoutedPath[] | null {
  for (const [first, second] of [
    [0, 1],
    [1, 0],
  ]) {
    for (let shift = 0; shift < DIRECTIONS.length; shift++) {
      const order = [...DIRECTIONS.slice(shift), ...DIRECTIONS.slice(0, shift)];
      const firstRoute = findRoute(
        startCells[first],
        targets[first],
        obstacleCells,
        startCells,
        exitCells,
        gridSize,
        order,
        new Map(),
      );
      if (!firstRoute) continue;

      const straightCells = new Map<number, 'horizontal' | 'vertical'>();
      const usedCells = new Set<number>();
      firstRoute.cells.forEach((cell, index) => {
        usedCells.add(cell);
        const heading = firstRoute.headings[index];
        if (
          index > 0 &&
          index < firstRoute.cells.length - 1 &&
          heading === firstRoute.headings[index + 1]
        ) {
          straightCells.set(
            cell,
            heading === 'east' || heading === 'west' ? 'horizontal' : 'vertical',
          );
        }
      });
      // Cells where the first route turns are off limits to the second.
      const blocked = new Set(obstacleCells);
      usedCells.forEach((cell) => {
        if (
          !straightCells.has(cell) &&
          cell !== startCells[first] &&
          cell !== targets[first]
        ) {
          blocked.add(cell);
        }
      });

      for (let secondShift = 0; secondShift < DIRECTIONS.length; secondShift++) {
        const secondOrder = [
          ...DIRECTIONS.slice(secondShift),
          ...DIRECTIONS.slice(0, secondShift),
        ];
        const secondRoute = findRoute(
          startCells[second],
          targets[second],
          blocked,
          startCells,
          exitCells,
          gridSize,
          secondOrder,
          straightCells,
        );
        if (secondRoute) {
          const routes: RoutedPath[] = [];
          routes[first] = firstRoute;
          routes[second] = secondRoute;
          return routes;
        }
      }
    }
  }
  return null;
}

// The pipe a route needs in its cell at `index` (not the first or last cell).
function pieceForRouteCell(route: RoutedPath, index: number): PipePiece {
  const cameFrom = OPPOSITE[route.headings[index]];
  const goesTo = route.headings[index + 1];
  if (goesTo === OPPOSITE[cameFrom]) {
    return { kind: 'straight', rotation: goesTo === 'east' || goesTo === 'west' ? 0 : 1 };
  }
  const rotation = [0, 1, 2, 3].find((turn) => {
    const openings = getPipeConnections({ kind: 'corner', rotation: turn });
    return openings.includes(cameFrom) && openings.includes(goesTo);
  })!;
  return { kind: 'corner', rotation };
}

// Pieces already on the board when a round starts. 'locked' can't be moved or
// turned; 'turn' is the right piece turned the wrong way, for the child to fix.
type PresetPipe = { piece: PipePiece; mode: 'locked' | 'turn' };

// Taken from a real solution, so the board stays solvable. One extra locked piece
// sits on the way to a wrong name, so the presets don't give the answer away.
function buildPresets(
  levelIndex: number,
  gridSize: number,
  startCells: number[],
  exits: Exit[],
  obstacleCells: ReadonlySet<number>,
  layoutSeed: number,
): Map<number, PresetPipe> {
  const presets = new Map<number, PresetPipe>();
  const exitCells = exits.map((exit) => exit.cell);
  const targets = startCells.map(
    (_, startIndex) => exits.find((exit) => exit.owner === startIndex)?.cell ?? exitCells[0],
  );
  const routes =
    startCells.length > 1
      ? solveRoutes(obstacleCells, startCells, targets, exitCells, gridSize)
      : [
          findRoute(
            startCells[0],
            targets[0],
            obstacleCells,
            startCells,
            exitCells,
            gridSize,
            DIRECTIONS,
            new Map(),
          ),
        ];
  if (!routes || routes.some((route) => !route)) return presets;

  let seed = (layoutSeed + 1) * 2654435761 + levelIndex * 97;
  const random = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const shuffle = <T,>(items: T[]): T[] => {
    for (let index = items.length - 1; index > 0; index--) {
      const swapIndex = Math.floor(random() * (index + 1));
      [items[index], items[swapIndex]] = [items[swapIndex], items[index]];
    }
    return items;
  };

  // Every in-between cell of the solution, with the piece it needs. A cell both
  // routes use is where they cross.
  const solution = new Map<number, PipePiece>();
  for (const route of routes as RoutedPath[]) {
    for (let index = 1; index < route.cells.length - 1; index++) {
      const cell = route.cells[index];
      solution.set(
        cell,
        solution.has(cell)
          ? { kind: 'cross', rotation: 0 }
          : pieceForRouteCell(route, index),
      );
    }
  }

  const cells = shuffle([...solution.keys()]);
  const lockedCount = Math.max(1, Math.min(levelIndex === 0 ? 1 : 2, Math.floor(cells.length / 4)));
  const turnCount = Math.min(levelIndex === 0 ? 2 : 3, Math.floor(cells.length / 3));
  for (const cell of cells.slice(0, lockedCount)) {
    presets.set(cell, { piece: solution.get(cell)!, mode: 'locked' });
  }
  for (const cell of cells.slice(lockedCount)) {
    if (presets.size >= lockedCount + turnCount) break;
    const piece = solution.get(cell)!;
    if (piece.kind === 'cross') continue;
    // Any other way round is wrong (a straight pipe only has two).
    const turns = piece.kind === 'straight' ? [1] : [1, 2, 3];
    const rotation = (piece.rotation + turns[Math.floor(random() * turns.length)]) % 4;
    presets.set(cell, { piece: { kind: piece.kind, rotation }, mode: 'turn' });
  }

  const decoy = exits.find((exit) => exit.owner === null);
  if (decoy) {
    const decoyRoute = findRoute(
      startCells[0],
      decoy.cell,
      obstacleCells,
      startCells,
      exitCells,
      gridSize,
      DIRECTIONS,
      new Map(),
    );
    if (decoyRoute) {
      const options = shuffle(
        decoyRoute.cells
          .map((cell, index) => ({ cell, index }))
          .filter(
            ({ cell, index }) =>
              index > 0 && index < decoyRoute.cells.length - 1 && !solution.has(cell),
          ),
      );
      if (options[0]) {
        presets.set(options[0].cell, {
          piece: pieceForRouteCell(decoyRoute, options[0].index),
          mode: 'locked',
        });
      }
    }
  }

  return presets;
}

function getObstacleCells(
  levelIndex: number,
  roundIndex: number,
  gridSize: number,
  startCells: number[],
  exitCells: number[],
  layoutSeed: number,
  targets?: number[],
): Set<number> {
  let seed =
    (levelIndex + 1) * 1009 + (roundIndex + 1) * 7919 + gridSize + layoutSeed;
  const random = (): number => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const candidates = Array.from(
    { length: gridSize * gridSize },
    (_, cell) => cell,
  ).filter(
    (cell) => !startCells.includes(cell) && !exitCells.includes(cell),
  );

  for (let index = candidates.length - 1; index > 0; index--) {
    const swapIndex = Math.floor(random() * (index + 1));
    [candidates[index], candidates[swapIndex]] = [
      candidates[swapIndex],
      candidates[index],
    ];
  }

  const obstacles = new Set<number>();
  // Farm is the first level but gets a denser board; the reachability check keeps it solvable.
  const targetCount = Math.floor(
    gridSize * gridSize * (levelIndex === 0 ? 0.32 : 0.16),
  );

  for (const cell of candidates) {
    obstacles.add(cell);
    if (
      !areExitsReachable(obstacles, startCells, exitCells, gridSize) ||
      (targets &&
        !areRoutesSolvable(obstacles, startCells, targets, exitCells, gridSize))
    ) {
      obstacles.delete(cell);
      continue;
    }
    if (obstacles.size === targetCount) break;
  }

  return obstacles;
}


// `owner` is the index of the start whose animal this name matches (null = decoy).
type Exit = { cell: number; round: AnimalRound; owner: number | null };
type Start = { cell: number; round: AnimalRound };

function randomLayoutSeed(): number {
  return Math.floor(Math.random() * 1000);
}

function shuffledIndices(length: number): number[] {
  const order = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index--) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [order[index], order[swapIndex]] = [order[swapIndex], order[index]];
  }
  return order;
}

const SLOT_ORDERS = [
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
];

// Animals on the left: one normally, two on dual levels (the second is the next in the list).
function buildStarts(
  levelIndex: number,
  animalIndex: number,
  gridSize: number,
): Start[] {
  const { rounds, dual } = ANIMAL_LEVELS[levelIndex];
  const starts: Start[] = [{ cell: 0, round: rounds[animalIndex] }];
  if (dual) {
    starts.push({
      cell: (gridSize - 1) * gridSize,
      round: rounds[(animalIndex + 1) % rounds.length],
    });
  }
  return starts;
}

// Names on the right at fixed rows: each start's own name plus a decoy.
function buildExits(
  levelIndex: number,
  roundIndex: number,
  gridSize: number,
  layoutSeed: number,
): Exit[] {
  const { rounds, dual } = ANIMAL_LEVELS[levelIndex];
  const rows = EXIT_ROWS[
    (roundIndex + levelIndex + layoutSeed) % EXIT_ROWS.length
  ].map((row) => Math.round((row * (gridSize - 1)) / 7));

  if (dual) {
    const slots: Array<{ round: AnimalRound; owner: number | null }> = [
      { round: rounds[roundIndex], owner: 0 },
      { round: rounds[(roundIndex + 1) % rounds.length], owner: 1 },
      { round: rounds[(roundIndex + 2) % rounds.length], owner: null },
    ];
    const order = SLOT_ORDERS[layoutSeed % SLOT_ORDERS.length];
    return rows.map((row, slot) => ({
      cell: row * gridSize + gridSize - 1,
      ...slots[order[slot]],
    }));
  }

  const targetSlot = (roundIndex * 2 + levelIndex + layoutSeed) % rows.length;
  let distractor = 1;
  return rows.map((row, slot) => {
    const isTarget = slot === targetSlot;
    const source = isTarget
      ? rounds[roundIndex]
      : rounds[(roundIndex + distractor++) % rounds.length];
    return {
      cell: row * gridSize + gridSize - 1,
      round: source,
      owner: isTarget ? 0 : null,
    };
  });
}

// Water inside one cell for one animal's flow. `fill` is how far the water has got
// through this cell: 0 = not yet, 0..0.5 = coming in to the middle, 0.5..1 = going
// out of every other opening, 1+ = full. The start cell has no way in, so it fills
// its way out over the whole step.
type CellFlow = {
  incoming: Direction | null;
  exits: Direction[];
  fill: number;
};

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));

function waterSegment(key: string, d: string, amount: number) {
  if (amount <= 0) return null;
  return (
    <path
      className={styles.flowingWater}
      d={d}
      fill="none"
      key={key}
      pathLength="100"
      stroke="#9cf6ff"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth="9"
      style={{ strokeDashoffset: 100 * (1 - amount) }}
    />
  );
}

// Rings across an arm, 30 units out from the middle (bamboo joints, toy stripes).
const BAND_RECT: Record<Direction, { x: number; y: number; width: number; height: number }> = {
  north: { x: 36, y: 18, width: 28, height: 5 },
  east: { x: 77, y: 36, width: 5, height: 28 },
  south: { x: 36, y: 77, width: 28, height: 5 },
  west: { x: 18, y: 36, width: 5, height: 28 },
};

function PipeArtwork({
  piece,
  terminal,
  connected,
  locked = false,
  flows = [],
  look = PIPE_LOOKS[0],
}: {
  /** What the pipes are made of this round. */
  look?: PipeLook;
  piece?: PipePiece;
  terminal?: 'start' | 'end';
  connected: boolean;
  /** A board piece that can't be moved: darker metal with bolts. */
  locked?: boolean;
  flows?: CellFlow[];
}) {
  const connections = terminal
    ? terminal === 'start'
      ? ['east']
      : ['west']
    : piece
      ? getPipeConnections(piece)
      : [];
  const colors = locked ? look.locked : terminal || connected ? look.connected : look.normal;
  const path = connections
    .map((direction) => `M 50 50 L ${SVG_ENDPOINT[direction as Direction]}`)
    .join(' ');

  return (
    <svg
      className={styles.pipeArtwork}
      viewBox="0 0 100 100"
      aria-hidden="true"
    >
      <path
        d={path}
        fill="none"
        stroke={colors.rim}
        strokeLinecap="butt"
        strokeWidth="26"
      />
      <rect x="37" y="37" width="26" height="26" fill={colors.rim} />
      <path
        d={path}
        fill="none"
        stroke={colors.fill}
        strokeLinecap="butt"
        strokeWidth="18"
      />
      <rect x="41" y="41" width="18" height="18" fill={colors.fill} />
      {look.bands
        ? connections.map((direction) => (
            <rect key={direction} {...BAND_RECT[direction as Direction]} rx="1.5" fill={look.bands} />
          ))
        : null}
      {look.shine ? (
        <path d={path} fill="none" stroke={look.shine} strokeLinecap="round" strokeWidth="3" opacity="0.8" />
      ) : null}
      {locked
        ? [
            [16, 16],
            [84, 16],
            [16, 84],
            [84, 84],
          ].map(([cx, cy]) => (
            <g key={`${cx}-${cy}`}>
              <circle cx={cx} cy={cy} r="6" fill="#8c979f" stroke="#262b30" strokeWidth="2" />
              <circle cx={cx - 1.5} cy={cy - 1.5} r="2" fill="#d5dde2" />
            </g>
          ))
        : null}
      {flows.flatMap((flow, flowIndex) => {
        const segments = [];
        if (flow.incoming) {
          segments.push(
            waterSegment(
              `${flowIndex}-in`,
              `M ${SVG_ENDPOINT[flow.incoming]} L 50 50`,
              clamp01(flow.fill * 2),
            ),
          );
        }
        const outAmount = flow.incoming
          ? clamp01(flow.fill * 2 - 1)
          : clamp01(flow.fill);
        for (const direction of flow.exits) {
          segments.push(
            waterSegment(
              `${flowIndex}-${direction}`,
              `M 50 50 L ${SVG_ENDPOINT[direction]}`,
              outAmount,
            ),
          );
        }
        return segments;
      })}
    </svg>
  );
}

function EmptyGridContent() {
  const { loaded, initialState, loadError, saveError, save, retry } = useLessonState('animals');
  // True right after a tool is picked, so the next click on a different pipe replaces it.
  const toolJustChosenRef = useRef(false);
  // Last rotation the user gave each pipe kind; new pipes of that kind start with it.
  const lastRotationRef = useRef<Partial<Record<PipeKind, number>>>({});
  // How far the water has got, in cells from the start (one clock for drawing and timing).
  const [waterProgress, setWaterProgress] = useState(0);
  const waterProgressRef = useRef(0);
  // Furthest the water can get through the pipes as they are now; it waits there.
  const waterLimitRef = useRef(0);
  const waterStepSecondsRef = useRef(FLOW_DURATION_SECONDS);
  const [tabVisible, setTabVisible] = useState(true);
  const [levelIndex, setLevelIndex] = useState(0);
  const [roundIndex, setRoundIndex] = useState(0);
  // The countdown starts at the first pipe placed or rotated.
  const [roundStarted, setRoundStarted] = useState(false);
  const [flowStarted, setFlowStarted] = useState(false);
  const [timeLeft, setTimeLeft] = useState(buildSeconds(0));
  const [timedOut, setTimedOut] = useState(false);
  const [layoutSeed, setLayoutSeed] = useState(0);
  // Each new round the pipes are made of something different (pipeLooks.ts).
  const [lookIndex, setLookIndex] = useState(0);
  const pipeLook = PIPE_LOOKS[lookIndex];
  const [animalOrder, setAnimalOrder] = useState(() =>
    Array.from({ length: ANIMAL_LEVELS[0].rounds.length }, (_, index) => index),
  );
  const [finishedLevels, setFinishedLevels] = useState<boolean[]>(() =>
    ANIMAL_LEVELS.map(() => false),
  );
  const finishedLevelsRef = useRef<boolean[]>(ANIMAL_LEVELS.map(() => false));
  const [progressLoaded, setProgressLoaded] = useState(false);
  const [pipes, setPipes] = useState<Array<PipePiece | null>>(() =>
    Array(CELL_COUNT).fill(null),
  );
  const [selectedPipe, setSelectedPipe] = useState<PipePiece>(
    PIPE_TOOLS[0].piece,
  );
  const level = ANIMAL_LEVELS[levelIndex];
  const animalIndex = animalOrder[roundIndex];
  const gridSize = LEVEL_GRID_SIZES[levelIndex];
  // The board only changes between rounds; the obstacle solver is too slow to run on
  // every frame of the water.
  const board = useMemo(() => {
    const boardStarts = buildStarts(levelIndex, animalIndex, gridSize);
    const boardStartCells = boardStarts.map((start) => start.cell);
    const boardExits = buildExits(levelIndex, animalIndex, gridSize, layoutSeed);
    const boardExitCells = boardExits.map((exit) => exit.cell);
    const boardObstacles = getObstacleCells(
      levelIndex,
      roundIndex,
      gridSize,
      boardStartCells,
      boardExitCells,
      layoutSeed,
      ANIMAL_LEVELS[levelIndex].dual
        ? boardStarts.map(
            (_, startIndex) =>
              boardExits.find((exit) => exit.owner === startIndex)?.cell ??
              boardExitCells[0],
          )
        : undefined,
    );
    return {
      starts: boardStarts,
      startCells: boardStartCells,
      exits: boardExits,
      exitCells: boardExitCells,
      obstacleCells: boardObstacles,
      presets: buildPresets(
        levelIndex,
        gridSize,
        boardStartCells,
        boardExits,
        boardObstacles,
        layoutSeed,
      ),
    };
  }, [levelIndex, roundIndex, animalIndex, gridSize, layoutSeed]);
  const { starts, startCells, exits, exitCells, obstacleCells, presets } = board;
  const animalNames = starts.map((start) => start.round.animal).join(' and ');
  const crossPassesStraight = Boolean(level.dual);
  // What is on each cell: locked presets always win; a 'turn' preset shows until the
  // child turns it (the turned piece is then kept in `pipes`).
  const boardPipes = useMemo(
    () =>
      pipes.map((pipe, cell) => {
        const preset = presets.get(cell);
        if (!preset) return pipe;
        return preset.mode === 'locked' ? preset.piece : (pipe ?? preset.piece);
      }),
    [pipes, presets],
  );
  const flows = useMemo(
    () =>
      board.starts.map((start) =>
        getFlowSteps(
          boardPipes,
          start.cell,
          board.startCells,
          board.exitCells,
          board.obstacleCells,
          gridSize,
          crossPassesStraight,
        ),
      ),
    [board, boardPipes, gridSize, crossPassesStraight],
  );
  const routeComplete = starts.every((_, startIndex) =>
    exits.some(
      (exit) =>
        exit.owner === startIndex && flows[startIndex].steps[exit.cell] >= 0,
    ),
  );
  const wrongExit = exits.find((exit) =>
    flows.some(
      (flow, startIndex) =>
        exit.owner !== startIndex && flow.steps[exit.cell] >= 0,
    ),
  );
  const flowDurationSeconds = routeComplete
    ? FLOW_DURATION_SECONDS / COMPLETE_FLOW_SPEEDUP
    : FLOW_DURATION_SECONDS * (level.dual ? DUAL_FLOW_SLOWDOWN : 1);
  const waterRunning = (flowStarted || routeComplete) && !timedOut;
  const targetStep = Math.max(
    0,
    ...exits.map((exit) =>
      exit.owner === null ? 0 : flows[exit.owner].steps[exit.cell],
    ),
  );
  // The water is all the way through a cell one step after it enters.
  const waterLimit = Math.max(0, ...flows.flatMap((flow) => flow.steps)) + 1;
  // Name cells fill to their middle, half a step after the water enters them.
  const waterArrived = routeComplete && waterProgress >= targetStep + 0.5;
  const waterMoving = waterProgress < waterLimit;

  function cellFlows(cell: number): CellFlow[] {
    return flows.flatMap((flow) => {
      const step = flow.steps[cell];
      if (step < 0) return [];
      const incoming = flow.incoming[cell];
      let exits: Direction[];
      if (startCells.includes(cell)) exits = ['east'];
      else if (exitCells.includes(cell)) exits = [];
      else if (crossPassesStraight && incoming && boardPipes[cell]?.kind === 'cross')
        exits = [OPPOSITE[incoming]];
      else
        exits = getPipeConnections(boardPipes[cell]!).filter((d) => d !== incoming);
      return [{ incoming, exits, fill: waterProgress - step }];
    });
  }
  const isLastRound = roundIndex === ROUNDS_PER_LEVEL - 1;
  const lessonComplete =
    waterArrived && isLastRound && finishedLevels.every(Boolean);
  const completedLevels = finishedLevels.filter(Boolean).length;

  useEffect(() => {
    waterLimitRef.current = waterLimit;
    waterStepSecondsRef.current = flowDurationSeconds;
  });

  // Advance the water. It waits at the end of the pipes (or a cut) until they go on.
  useEffect(() => {
    if (!waterRunning) return;
    let frame = 0;
    let last = performance.now();
    const tick = (now: number) => {
      // Capped so a hidden tab (no frames) doesn't make the water jump ahead.
      const elapsed = Math.min(0.1, (now - last) / 1000);
      last = now;
      const current = waterProgressRef.current;
      const next = Math.min(
        waterLimitRef.current,
        current + elapsed / waterStepSecondsRef.current,
      );
      if (next !== current) {
        waterProgressRef.current = next;
        setWaterProgress(next);
      }
      frame = window.requestAnimationFrame(tick);
    };
    frame = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame);
  }, [waterRunning]);

  function resetWater(): void {
    waterProgressRef.current = 0;
    setWaterProgress(0);
  }

  useEffect(() => {
    if (!waterArrived || !isLastRound) return;
    if (finishedLevelsRef.current[levelIndex]) return;
    const next = finishedLevelsRef.current.map((done, index) => done || index === levelIndex);
    finishedLevelsRef.current = next;
    setFinishedLevels(next);
    save({ finishedLevels: next });
  }, [waterArrived, isLastRound, levelIndex, save]);

  useEffect(() => {
    if (routeComplete) recordAnswer('starter', true);
  }, [routeComplete]);

  const hasWrongExit = Boolean(wrongExit);
  useEffect(() => {
    if (hasWrongExit) recordAnswer('starter', false);
  }, [hasWrongExit]);

  // The countdown pauses while the tab is hidden.
  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    if (!roundStarted || routeComplete) return;

    const timeoutId = window.setTimeout(() => {
      if (!tabVisible) return;
      if (timeLeft <= 1) {
        if (!flowStarted) {
          setFlowStarted(true);
          setTimeLeft(ROUND_TIME_LIMIT_SECONDS * timeScale(levelIndex));
        } else if (waterMoving) {
          // Water is still advancing along the pipes, so don't end the round yet;
          // this effect runs again once it stops (waterMoving is a dependency).
          return;
        } else {
          recordAnswer('starter', false);
          // Keep the board visible for a moment; the reset effect below clears it.
          setTimedOut(true);
          setRoundStarted(false);
        }
        return;
      }

      setTimeLeft(timeLeft - 1);
    }, 1000);

    return () => window.clearTimeout(timeoutId);
  }, [flowStarted, roundStarted, routeComplete, timeLeft, levelIndex, tabVisible, waterMoving]);

  function startFreshBoard(): void {
    resetWater();
    setTimedOut(false);
    setLayoutSeed(randomLayoutSeed());
    setPipes(Array(CELL_COUNT).fill(null));
    setFlowStarted(false);
    setTimeLeft(buildSeconds(levelIndex));
  }

  // The child gets time to look at the board; it resets on the button or after a pause.
  useEffect(() => {
    if (!timedOut) return;

    const timeoutId = window.setTimeout(startFreshBoard, 10000);
    return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedOut]);

  // The reward: each animal makes its sound, then its name is said.
  const cheer = starts.map((start) => `${start.round.sound}! ${start.round.animal}!`);
  const cheerText = cheer.join(' ');
  useEffect(() => {
    if (waterArrived) speak(cheerText);
  }, [waterArrived, cheerText]);

  useEffect(() => {
    pingLessonOpen('starter');
    const timeoutId = window.setTimeout(() => {
      setLayoutSeed(randomLayoutSeed());
      setLookIndex(pickPipeLook());
      setAnimalOrder(shuffledIndices(ANIMAL_LEVELS[0].rounds.length));
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const timeoutId = window.setTimeout(() => {
      if (initialState) {
        finishedLevelsRef.current = initialState.finishedLevels;
        setFinishedLevels(initialState.finishedLevels);
      }
      setProgressLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeoutId);
  }, [loaded, initialState]);

  function startLevel(index: number): void {
    setLevelIndex(index);
    setRoundIndex(0);
    setAnimalOrder(shuffledIndices(ANIMAL_LEVELS[index].rounds.length));
    setLayoutSeed(randomLayoutSeed());
    setLookIndex(pickPipeLook);
    resetWater();
    setPipes(Array(CELL_COUNT).fill(null));
    setRoundStarted(false);
    setFlowStarted(false);
    setTimeLeft(buildSeconds(index));
    setTimedOut(false);
  }

  function nextRound(): void {
    if (isLastRound) {
      startLevel((levelIndex + 1) % ANIMAL_LEVELS.length);
      return;
    }
    setRoundIndex((value) => value + 1);
    setLayoutSeed(randomLayoutSeed());
    setLookIndex(pickPipeLook);
    resetWater();
    setPipes(Array(CELL_COUNT).fill(null));
    setRoundStarted(false);
    setFlowStarted(false);
    setTimeLeft(buildSeconds(levelIndex));
    setTimedOut(false);
  }

  function placePipe(cellIndex: number, piece: PipePiece): void {
    if (timedOut || routeComplete) return;
    if (startCells.includes(cellIndex) || exitCells.includes(cellIndex)) return;
    // Pieces that came with the board can't be swapped (a 'turn' one only turns).
    if (presets.has(cellIndex)) return;
    toolJustChosenRef.current = false;
    setRoundStarted(true);
    setTimedOut(false);
    const rotation = lastRotationRef.current[piece.kind] ?? piece.rotation;
    setPipes((current) => {
      const next = [...current];
      next[cellIndex] = { ...piece, rotation };
      return next;
    });
  }

  function handleCellClick(cellIndex: number): void {
    if (startCells.includes(cellIndex) || exitCells.includes(cellIndex)) return;
    const preset = presets.get(cellIndex);
    if (preset) {
      if (preset.mode === 'turn') rotatePipe(cellIndex);
      return;
    }

    const existing = pipes[cellIndex];
    const replaceRequested =
      toolJustChosenRef.current && existing?.kind !== selectedPipe.kind;
    if (existing && !replaceRequested) {
      rotatePipe(cellIndex);
      return;
    }

    placePipe(cellIndex, selectedPipe);
  }

  function rotatePipe(cellIndex: number): void {
    if (timedOut || routeComplete) return;
    const preset = presets.get(cellIndex);
    if (preset?.mode === 'locked') return;
    toolJustChosenRef.current = false;
    setRoundStarted(true);
    setTimedOut(false);
    setPipes((current) => {
      const next = [...current];
      const pipe = next[cellIndex] ?? preset?.piece;
      if (!pipe || pipe.kind === 'cross') return current;
      const rotation = (pipe.rotation + 1) % DIRECTIONS.length;
      // New pieces copy the child's last turn; turning a board piece doesn't count.
      if (!preset) lastRotationRef.current[pipe.kind] = rotation;
      next[cellIndex] = { ...pipe, rotation };
      return next;
    });
  }

  function handleCellDrop(
    event: React.DragEvent<HTMLDivElement>,
    cellIndex: number,
  ): void {
    event.preventDefault();
    if (startCells.includes(cellIndex) || exitCells.includes(cellIndex)) return;

    const droppedPipe = parseDraggedPipe(
      event.dataTransfer.getData(PIPE_DRAG_TYPE),
    );
    if (droppedPipe) placePipe(cellIndex, droppedPipe);
  }

  function clearBoard(): void {
    if (routeComplete) return;
    resetWater();
    setPipes(Array(CELL_COUNT).fill(null));
    setRoundStarted(false);
    setFlowStarted(false);
    setTimeLeft(buildSeconds(levelIndex));
  }

  if (!progressLoaded) return <LessonStateLoading error={loadError} />;

  return (
    <main
      className={`${styles.page} ${levelIndex === 0 ? styles.farmTheme : ''} ${levelIndex === 1 ? styles.petsTheme : ''} ${levelIndex === 2 ? styles.wildTheme : ''}`}
    >
      <header className={lessonHeaderStyles.header} data-game="starter">
        <Link href="/zones/starter" className={lessonHeaderStyles.back}>
          <Image
            src="/assets/tinified/back.png"
            alt="Back"
            width={34}
            height={34}
          />
        </Link>
        <h1 className={styles.headerTitle}>Animal Pipes</h1>
        <span className={styles.lessonTag}>
          LEVEL {levelIndex + 1}/{ANIMAL_LEVELS.length}
        </span>
        <MusicToggle />
      </header>
      {lessonComplete && <UnlockToast />}

      <section className={styles.workspace} aria-label="Animal pipe game">
        {saveError && <LessonStateSaveError retry={retry} />}
        <div className={styles.gameLayout}>
          <div className={styles.boardArea}>
            <ol
              className={styles.levels}
              aria-label={`Levels completed: ${completedLevels} of ${ANIMAL_LEVELS.length}`}
            >
              {ANIMAL_LEVELS.map((item, index) => {
                const done = finishedLevels[index];
                const active = index === levelIndex;
                const label = (
                  <>
                    <span className={styles.levelNumber}>
                      {done ? '✓' : index + 1}
                    </span>
                    <span>
                      {item.title} ·{' '}
                      <span lang="th">{item.titleTh}</span>
                    </span>
                  </>
                );
                return (
                  <li
                    key={item.title}
                    className={`${styles.level} ${[styles.tabFarm, styles.tabPets, styles.tabWild, styles.tabSea][index]} ${active ? styles.levelCurrent : done ? styles.levelDone : ''}`}
                    aria-current={active ? 'step' : undefined}
                  >
                    {active ? (
                      label
                    ) : (
                      <button
                        className={styles.levelButton}
                        type="button"
                        onClick={() => startLevel(index)}
                      >
                        {label}
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>

            <div className={styles.boardHeading}>
              <p className={styles.status} aria-live="polite">
                {timedOut
                  ? 'Time is up! Do not worry, try again. · หมดเวลาแล้ว ไม่เป็นไร ลองอีกครั้งนะ'
                  : routeComplete
                  ? `Correct! ${starts.length > 1 ? `These are a ${starts[0].round.animal} and a ${starts[1].round.animal}` : `This is a ${animalNames}`}. · ใช่แล้ว!`
                  : wrongExit
                    ? 'That is not a match. Try another name. · ลองเลือกชื่ออื่น'
                    : level.dual
                      ? 'Connect each animal to its own name. · ต่อสัตว์แต่ละตัวไปที่ชื่อของมัน'
                      : ''}
              </p>
              {timedOut ? (
                <button
                  type="button"
                  className={styles.tryAgain}
                  onClick={startFreshBoard}
                >
                  🔄 Try again · ลองอีกครั้ง
                </button>
              ) : null}
              {!routeComplete && !flowStarted ? (
                <p className={styles.countdown} aria-live="off">
                  ⏳ Water starts in{' '}
                  <span className={timeLeft < 7 ? styles.countdownUrgent : undefined}>
                    {timeLeft}s
                  </span>{' '}
                  · น้ำจะไหลใน{' '}
                  <span className={timeLeft < 7 ? styles.countdownUrgent : undefined}>
                    {timeLeft}
                  </span>{' '}
                  วินาที
                </p>
              ) : !routeComplete && !timedOut ? (
                <p className={styles.countdown} aria-live="off">
                  💧 The water is coming! · น้ำมาแล้ว รีบต่อท่อ!
                </p>
              ) : null}
            </div>

            <div
              className={`${styles.grid} ${routeComplete ? styles.solved : ''}`}
              style={
                {
                  '--grid-size': gridSize,
                  '--grid-scale': gridSize / GRID_SIZE,
                } as React.CSSProperties
              }
              role="group"
              aria-label={`${gridSize} by ${gridSize} pipe board`}
            >
              {Array.from({ length: gridSize * gridSize }, (_, cellIndex) => {
                const start = starts.find((item) => item.cell === cellIndex);
                const isStart = Boolean(start);
                const exit = exits.find((item) => item.cell === cellIndex);
                const isObstacle = obstacleCells.has(cellIndex);
                const pipe = boardPipes[cellIndex];
                const preset = presets.get(cellIndex);
                const locked = preset?.mode === 'locked';
                // A 'turn' piece the child hasn't touched yet wiggles to ask for a turn.
                const turnHint = preset?.mode === 'turn' && !pipes[cellIndex] && !routeComplete;
                const canRotate = Boolean(pipe && pipe.kind !== 'cross' && !locked);
                const cellFlowList = cellFlows(cellIndex);
                const isConnected = cellFlowList.length > 0;
                const exitMatched =
                  exit !== undefined &&
                  exit.owner !== null &&
                  flows[exit.owner].steps[cellIndex] >= 0;
                // Once solved, every cell off the finished route falls away.
                const falling = routeComplete && !isConnected ? styles.falling : '';
                const fallStyle = {
                  '--fall-delay': `${0.4 + ((cellIndex * 37) % 10) * 0.07}s`,
                  '--fall-spin': `${(((cellIndex * 53) % 9) - 4) * 9}deg`,
                } as React.CSSProperties;
                const row = Math.floor(cellIndex / gridSize) + 1;
                const column = (cellIndex % gridSize) + 1;

                if (isObstacle) {
                  return (
                    <div
                      className={`${styles.cell} ${styles.obstacleCell} ${falling}`}
                      key={cellIndex}
                      style={fallStyle}
                      role="img"
                      aria-label={`${level.obstacle.name} obstacle. Pipes cannot be placed here.`}
                    >
                      <span className={styles.obstacleEmoji} aria-hidden="true">
                        {level.obstacle.emoji}
                      </span>
                    </div>
                  );
                }

                if (isStart || exit) {
                  const cheering = waterArrived && (isStart || exitMatched);
                  return (
                    <div
                      className={`${styles.cell} ${styles.terminal} ${isStart ? styles.startTerminal : styles.endTerminal} ${exit && isConnected ? (exitMatched ? styles.exitRight : styles.exitWrong) : ''} ${cheering ? styles.cheering : ''} ${falling}`}
                      style={fallStyle}
                      key={cellIndex}
                      role="img"
                      aria-label={
                        start
                          ? `Picture of a ${start.round.animal}`
                          : `Exit: ${exit?.round.animal}`
                      }
                    >
                      <PipeArtwork
                        look={pipeLook}
                        terminal={isStart ? 'start' : 'end'}
                        connected={isConnected}
                        flows={cellFlowList}
                      />
                      {start ? (
                        <span className={styles.terminalEmoji}>
                          {start.round.animalEmoji}
                        </span>
                      ) : (
                        <span className={styles.terminalLabel}>
                          {exit?.round.animal}
                        </span>
                      )}
                      {cheering && start ? (
                        <span className={styles.soundBubble} aria-hidden="true">
                          {start.round.sound}!
                        </span>
                      ) : null}
                      {cheering && exit ? (
                        <span className={styles.splash} aria-hidden="true">
                          {[0, 1, 2, 3, 4, 5, 6, 7].map((drop) => (
                            <i
                              key={drop}
                              style={{ '--angle': `${drop * 45 + 20}deg` } as React.CSSProperties}
                            />
                          ))}
                        </span>
                      ) : null}
                    </div>
                  );
                }

                return (
                  <div
                    className={`${styles.pipeCell} ${falling}`}
                    key={cellIndex}
                    style={fallStyle}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => handleCellDrop(event, cellIndex)}
                  >
                    <button
                      className={`${styles.cell} ${pipe ? styles.occupiedCell : styles.emptyCell} ${isConnected ? styles.connectedCell : ''} ${locked ? styles.lockedCell : ''} ${turnHint ? styles.turnHint : ''}`}
                      data-grid-cell={cellIndex}
                      type="button"
                      draggable={false}
                      aria-label={`Row ${row}, column ${column}, ${pipe ? `${locked ? 'fixed ' : ''}${pipe.kind} pipe${canRotate ? '. Click to rotate clockwise' : ''}` : 'empty cell'}${isConnected ? ', connected to start' : ''}`}
                      title={
                        locked
                          ? 'This pipe is fixed · ท่อนี้หมุนไม่ได้'
                          : canRotate
                            ? 'Click to rotate clockwise'
                            : undefined
                      }
                      onClick={() => handleCellClick(cellIndex)}
                    >
                      {pipe ? (
                        <PipeArtwork
                          look={pipeLook}
                          piece={pipe}
                          locked={locked}
                          connected={isConnected}
                          flows={cellFlowList}
                        />
                      ) : null}
                    </button>
                    {canRotate ? (
                      <button
                        className={styles.rotateButton}
                        type="button"
                        draggable={false}
                        aria-label={`Rotate ${pipe?.kind} pipe clockwise`}
                        title="Rotate pipe clockwise"
                        onClick={() => rotatePipe(cellIndex)}
                      >
                        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                          <path
                            d="M20 7v5h-5M20 12a8 8 0 1 1-2.34-5.66L20 9"
                            fill="none"
                            stroke="currentColor"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                          />
                        </svg>
                      </button>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          <aside className={styles.toolPanel} aria-label="Pipe pieces">
            <p className={styles.toolTitle} aria-hidden="true">
              Pipes · <span lang="th">ท่อ</span>
            </p>
            <div className={styles.toolGrid}>
              {PIPE_TOOLS.map((tool) => {
                const selected =
                  selectedPipe.kind === tool.piece.kind &&
                  selectedPipe.rotation === tool.piece.rotation;
                return (
                  <button
                    className={`${styles.toolButton} ${selected ? styles.selectedTool : ''}`}
                    key={tool.id}
                    type="button"
                    draggable
                    aria-pressed={selected}
                    aria-label={tool.description}
                    title={tool.description}
                    onClick={() => {
                      toolJustChosenRef.current = true;
                      setSelectedPipe(tool.piece);
                    }}
                    onDragStart={(event) => {
                      toolJustChosenRef.current = true;
                      setSelectedPipe(tool.piece);
                      event.dataTransfer.setData(
                        PIPE_DRAG_TYPE,
                        `${tool.piece.kind}:${tool.piece.rotation}`,
                      );
                      event.dataTransfer.effectAllowed = 'copy';
                    }}
                  >
                    <PipeArtwork look={pipeLook} piece={tool.piece} connected={false} />
                  </button>
                );
              })}
            </div>
            <button
              className={styles.hearButton}
              type="button"
              aria-label="Hear the animal's name"
              onClick={() => speak(animalNames)}
            >
              <span>🔊 Hear the word</span>
              <span lang="th" className={styles.thLine}>ฟังคำศัพท์</span>
            </button>
            {waterArrived && !lessonComplete ? (
              <button
                className={styles.nextButton}
                type="button"
                onClick={nextRound}
              >
                {isLastRound ? 'Next level' : 'Next animal'} ·{' '}
                {isLastRound ? 'ด่านต่อไป' : 'สัตว์ตัวต่อไป'} →
              </button>
            ) : null}
            {lessonComplete ? (
              <Link href="/zones/starter" className={styles.nextButton}>
                All done! · กลับไปหน้าบทเรียน
              </Link>
            ) : null}
            <button
              className={styles.clearButton}
              type="button"
              disabled={routeComplete}
              onClick={clearBoard}
            >
              Clear board
            </button>
          </aside>
        </div>
      </section>
    </main>
  );
}

export default function EmptyGrid() {
  return (
    <>
      <EmptyGridContent />
      <GameStatsFooter game="starter" totalLessons={STARTER_LESSON_COUNT} />
    </>
  );
}
