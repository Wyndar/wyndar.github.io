import {
  Direction,
  SupportedWireMasks,
  type Direction as DirectionValue,
  type WireMask,
} from './directions.ts';
import {
  arrangementKey,
  CELL_COUNT,
  directionBetween,
  findBlank,
  neighbours,
  rowOf,
  columnOf,
} from './board.ts';
import { createSeededRandom, type RandomSource } from './random.ts';
import { solveSignal } from './signal.ts';
import type { BorderPort, PuzzleDefinition, WireTile } from './types.ts';

interface EndpointPair {
  source: BorderPort;
  receiver: BorderPort;
}

const PORTS: BorderPort[] = [
  ...[0, 1, 2].map((column) => ({
    cellIndex: column,
    outwardDirection: Direction.North,
  })),
  ...[0, 1, 2].map((row) => ({
    cellIndex: row * 3 + 2,
    outwardDirection: Direction.East,
  })),
  ...[0, 1, 2].map((column) => ({
    cellIndex: 6 + column,
    outwardDirection: Direction.South,
  })),
  ...[0, 1, 2].map((row) => ({
    cellIndex: row * 3,
    outwardDirection: Direction.West,
  })),
];

function isCorner(index: number): boolean {
  return [0, 2, 6, 8].includes(index);
}

function chooseEndpoints(random: RandomSource): EndpointPair {
  const candidates = PORTS.flatMap((source) =>
    PORTS.flatMap((receiver) => {
      const sameCell = source.cellIndex === receiver.cellIndex;
      const sameEdge = source.outwardDirection === receiver.outwardDirection;
      const rowDistance = Math.abs(rowOf(source.cellIndex) - rowOf(receiver.cellIndex));
      const columnDistance = Math.abs(columnOf(source.cellIndex) - columnOf(receiver.cellIndex));
      const extremelyShort = rowDistance + columnDistance < 2;

      if (
        sameCell ||
        sameEdge ||
        extremelyShort ||
        (isCorner(source.cellIndex) && source.cellIndex === receiver.cellIndex)
      ) {
        return [];
      }

      return [{ source, receiver }];
    }),
  );

  return random.pick(candidates);
}

function pathHasTurn(path: number[]): boolean {
  if (path.length < 3) {
    return false;
  }

  for (let index = 1; index < path.length - 1; index += 1) {
    if (
      directionBetween(path[index - 1] as number, path[index] as number) !==
      directionBetween(path[index] as number, path[index + 1] as number)
    ) {
      return true;
    }
  }
  return false;
}

export function generatePath(
  source: BorderPort,
  receiver: BorderPort,
  random: RandomSource,
): number[] | null {
  const targetLengths = random.shuffle([4, 5, 6]);

  for (const targetLength of targetLengths) {
    const path = [source.cellIndex];
    const visited = new Set(path);

    const search = (currentIndex: number): boolean => {
      if (path.length === targetLength) {
        return currentIndex === receiver.cellIndex && pathHasTurn(path);
      }
      if (currentIndex === receiver.cellIndex) {
        return false;
      }

      const remainingMoves = targetLength - path.length;
      const rowDistance = Math.abs(rowOf(currentIndex) - rowOf(receiver.cellIndex));
      const columnDistance = Math.abs(columnOf(currentIndex) - columnOf(receiver.cellIndex));
      if (rowDistance + columnDistance > remainingMoves) {
        return false;
      }

      for (const next of random.shuffle(neighbours(currentIndex))) {
        if (visited.has(next.index)) {
          continue;
        }
        visited.add(next.index);
        path.push(next.index);
        if (search(next.index)) {
          return true;
        }
        path.pop();
        visited.delete(next.index);
      }
      return false;
    };

    if (search(source.cellIndex)) {
      return [...path];
    }
  }

  return null;
}

function pathMask(
  path: number[],
  index: number,
  source: BorderPort,
  receiver: BorderPort,
): WireMask {
  const cellIndex = path[index] as number;
  const firstDirection =
    index === 0
      ? source.outwardDirection
      : directionBetween(cellIndex, path[index - 1] as number);
  const secondDirection =
    index === path.length - 1
      ? receiver.outwardDirection
      : directionBetween(cellIndex, path[index + 1] as number);
  const mask = firstDirection | secondDirection;

  if (!SupportedWireMasks.includes(mask as WireMask)) {
    throw new Error(`Generated unsupported path mask ${mask}.`);
  }
  return mask as WireMask;
}

function createSolvedTiles(
  path: number[],
  source: BorderPort,
  receiver: BorderPort,
  random: RandomSource,
): Array<WireTile | null> {
  const pathSet = new Set(path);
  const availableBlankCells = Array.from({ length: CELL_COUNT }, (_, index) => index).filter(
    (index) => !pathSet.has(index),
  );
  const blankIndex = random.pick(availableBlankCells);
  const pathMasks = path.map((_, index) => pathMask(path, index, source, receiver));
  let nextId = 1;

  return Array.from({ length: CELL_COUNT }, (_, index) => {
    if (index === blankIndex) {
      return null;
    }

    const pathIndex = path.indexOf(index);
    const mask =
      pathIndex >= 0
        ? (pathMasks[pathIndex] as WireMask)
        : random.next() < 0.7
          ? random.pick(pathMasks)
          : random.pick(SupportedWireMasks);

    return { id: `wire-${nextId++}`, mask };
  });
}

function legalTileIndices(blankIndex: number): number[] {
  return neighbours(blankIndex).map(({ index }) => index);
}

function applyShuffleMove(
  tiles: Array<WireTile | null>,
  tileIndex: number,
): Array<WireTile | null> {
  const blankIndex = findBlank(tiles);
  const nextTiles = [...tiles];
  [nextTiles[blankIndex], nextTiles[tileIndex]] = [
    nextTiles[tileIndex] as WireTile,
    null,
  ];
  return nextTiles;
}

function isOneMoveFromSolved(
  tiles: Array<WireTile | null>,
  source: BorderPort,
  receiver: BorderPort,
): boolean {
  const blankIndex = findBlank(tiles);
  return legalTileIndices(blankIndex).some((tileIndex) =>
    solveSignal(applyShuffleMove(tiles, tileIndex), source, receiver).receiverPowered,
  );
}

function shuffleSolvedBoard(
  solvedTiles: Array<WireTile | null>,
  source: BorderPort,
  receiver: BorderPort,
  random: RandomSource,
): { tiles: Array<WireTile | null>; moves: number[] } | null {
  for (let attempt = 0; attempt < 80; attempt += 1) {
    let tiles = [...solvedTiles];
    let previousBlank: number | null = null;
    const moves: number[] = [];
    const seen = new Set([arrangementKey(tiles)]);
    const moveTarget = 20 + random.integer(11);

    for (let move = 0; move < moveTarget; move += 1) {
      const blankIndex = findBlank(tiles);
      const candidates = legalTileIndices(blankIndex).filter(
        (tileIndex) => tileIndex !== previousBlank,
      );
      const unseen = candidates.filter((tileIndex) => {
        const candidate = applyShuffleMove(tiles, tileIndex);
        return !seen.has(arrangementKey(candidate));
      });
      const tileIndex = random.pick(unseen.length > 0 ? unseen : candidates);

      moves.push(blankIndex);
      previousBlank = blankIndex;
      tiles = applyShuffleMove(tiles, tileIndex);
      seen.add(arrangementKey(tiles));
    }

    if (
      !solveSignal(tiles, source, receiver).receiverPowered &&
      !isOneMoveFromSolved(tiles, source, receiver)
    ) {
      return { tiles, moves };
    }
  }
  return null;
}

export function reverseShuffle(
  initialTiles: Array<WireTile | null>,
  shuffleMoves: number[],
): Array<WireTile | null> {
  let tiles = [...initialTiles];
  for (const previousBlankIndex of [...shuffleMoves].reverse()) {
    tiles = applyShuffleMove(tiles, previousBlankIndex);
  }
  return tiles;
}

export function createPuzzle(seed: number): PuzzleDefinition {
  const random = createSeededRandom(seed);

  for (let attempt = 0; attempt < 160; attempt += 1) {
    const { source, receiver } = chooseEndpoints(random);
    const solutionPath = generatePath(source, receiver, random);
    if (!solutionPath) {
      continue;
    }

    const solvedTiles = createSolvedTiles(solutionPath, source, receiver, random);
    if (!solveSignal(solvedTiles, source, receiver).receiverPowered) {
      continue;
    }

    const shuffled = shuffleSolvedBoard(solvedTiles, source, receiver, random);
    if (!shuffled) {
      continue;
    }

    return {
      size: 3,
      seed,
      source,
      receiver,
      signalColor: 'signal-cyan',
      solvedTiles,
      initialTiles: shuffled.tiles,
      solutionPath,
      shuffleMoves: shuffled.moves,
    };
  }

  throw new Error('Unable to generate a valid Stack Trace puzzle.');
}

export function isSupportedMask(mask: DirectionValue): mask is WireMask {
  return SupportedWireMasks.includes(mask as WireMask);
}
