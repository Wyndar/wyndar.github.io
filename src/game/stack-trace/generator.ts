import {
  Direction,
  SupportedWireMasks,
  type Direction as DirectionValue,
  type WireMask,
} from './directions.ts';
import {
  arrangementKey,
  directionBetween,
  findBlank,
  neighbours,
  rowOf,
  columnOf,
} from './board.ts';
import { createSeededRandom, type RandomSource } from './random.ts';
import { solveSignal } from './signal.ts';
import type {
  BorderPort,
  Difficulty,
  PuzzleDefinition,
  SignalCircuit,
  SignalColor,
  WireTile,
} from './types.ts';

interface EndpointPair {
  source: BorderPort;
  receiver: BorderPort;
}

const SIGNAL_COLORS: SignalColor[] = ['signal-cyan', 'signal-amber'];

function portsForSize(size: number): BorderPort[] {
  return [
    ...Array.from({ length: size }, (_, column) => ({
      cellIndex: column,
      outwardDirection: Direction.North,
    })),
    ...Array.from({ length: size }, (_, row) => ({
      cellIndex: row * size + size - 1,
      outwardDirection: Direction.East,
    })),
    ...Array.from({ length: size }, (_, column) => ({
      cellIndex: size * (size - 1) + column,
      outwardDirection: Direction.South,
    })),
    ...Array.from({ length: size }, (_, row) => ({
      cellIndex: row * size,
      outwardDirection: Direction.West,
    })),
  ];
}

function chooseEndpoints(
  random: RandomSource,
  size: number,
  blockedCells: Set<number>,
): EndpointPair | null {
  const candidates = portsForSize(size).flatMap((source) =>
    portsForSize(size).flatMap((receiver) => {
      const sameCell = source.cellIndex === receiver.cellIndex;
      const sameEdge = source.outwardDirection === receiver.outwardDirection;
      const rowDistance = Math.abs(
        rowOf(source.cellIndex, size) - rowOf(receiver.cellIndex, size),
      );
      const columnDistance = Math.abs(
        columnOf(source.cellIndex, size) - columnOf(receiver.cellIndex, size),
      );

      if (
        sameCell ||
        sameEdge ||
        rowDistance + columnDistance < Math.max(2, size - 2) ||
        blockedCells.has(source.cellIndex) ||
        blockedCells.has(receiver.cellIndex)
      ) {
        return [];
      }
      return [{ source, receiver }];
    }),
  );

  return candidates.length > 0 ? random.pick(candidates) : null;
}

function pathHasTurn(path: number[], size: number): boolean {
  return path.slice(1, -1).some(
    (cell, index) =>
      directionBetween(path[index] as number, cell, size) !==
      directionBetween(cell, path[index + 2] as number, size),
  );
}

export function generatePath(
  source: BorderPort,
  receiver: BorderPort,
  random: RandomSource,
  size = 3,
  blockedCells = new Set<number>(),
): number[] | null {
  const lengths =
    size === 3 ? [4, 5, 6] : [7, 8, 9, 10, 11];
  const targetLengths = random.shuffle(lengths);

  for (const targetLength of targetLengths) {
    const path = [source.cellIndex];
    const visited = new Set([...blockedCells, source.cellIndex]);

    const search = (currentIndex: number): boolean => {
      if (path.length === targetLength) {
        return currentIndex === receiver.cellIndex && pathHasTurn(path, size);
      }
      if (currentIndex === receiver.cellIndex) {
        return false;
      }

      const remainingMoves = targetLength - path.length;
      const distance =
        Math.abs(rowOf(currentIndex, size) - rowOf(receiver.cellIndex, size)) +
        Math.abs(columnOf(currentIndex, size) - columnOf(receiver.cellIndex, size));
      if (distance > remainingMoves) {
        return false;
      }

      for (const next of random.shuffle(neighbours(currentIndex, size))) {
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
  size: number,
): WireMask {
  const cellIndex = path[index] as number;
  const firstDirection =
    index === 0
      ? source.outwardDirection
      : directionBetween(cellIndex, path[index - 1] as number, size);
  const secondDirection =
    index === path.length - 1
      ? receiver.outwardDirection
      : directionBetween(cellIndex, path[index + 1] as number, size);
  const mask = firstDirection | secondDirection;

  if (!SupportedWireMasks.includes(mask as WireMask)) {
    throw new Error(`Generated unsupported path mask ${mask}.`);
  }
  return mask as WireMask;
}

function createSolvedTiles(
  circuits: SignalCircuit[],
  size: number,
  random: RandomSource,
): Array<WireTile | null> {
  const pathCells = new Set(circuits.flatMap((circuit) => circuit.solutionPath));
  const cellCount = size * size;
  const blankIndex = random.pick(
    Array.from({ length: cellCount }, (_, index) => index).filter(
      (index) => !pathCells.has(index),
    ),
  );
  let nextId = 1;

  return Array.from({ length: cellCount }, (_, cellIndex) => {
    if (cellIndex === blankIndex) {
      return null;
    }

    const circuit = circuits.find(({ solutionPath }) => solutionPath.includes(cellIndex));
    const pathIndex = circuit?.solutionPath.indexOf(cellIndex) ?? -1;
    const mask =
      circuit && pathIndex >= 0
        ? pathMask(
            circuit.solutionPath,
            pathIndex,
            circuit.source,
            circuit.receiver,
            size,
          )
        : random.pick(SupportedWireMasks);

    return { id: `wire-${nextId++}`, mask };
  });
}

function applyShuffleMove(
  tiles: Array<WireTile | null>,
  tileIndex: number,
  _size = Math.sqrt(tiles.length),
): Array<WireTile | null> {
  const blankIndex = findBlank(tiles);
  const nextTiles = [...tiles];
  [nextTiles[blankIndex], nextTiles[tileIndex]] = [
    nextTiles[tileIndex] as WireTile,
    null,
  ];
  return nextTiles;
}

function allCircuitsPowered(
  tiles: Array<WireTile | null>,
  circuits: SignalCircuit[],
  size: number,
): boolean {
  return circuits.every((circuit) =>
    solveSignal(
      tiles,
      circuit.source,
      circuit.receiver,
      size,
    ).receiverPowered,
  );
}

function noCircuitsPowered(
  tiles: Array<WireTile | null>,
  circuits: SignalCircuit[],
  size: number,
): boolean {
  return circuits.every(
    (circuit) =>
      !solveSignal(
        tiles,
        circuit.source,
        circuit.receiver,
        size,
      ).receiverPowered,
  );
}

function isOneMoveFromSolved(
  tiles: Array<WireTile | null>,
  circuits: SignalCircuit[],
  size: number,
): boolean {
  const blankIndex = findBlank(tiles);
  return neighbours(blankIndex, size).some(({ index }) =>
    allCircuitsPowered(applyShuffleMove(tiles, index, size), circuits, size),
  );
}

function shuffleSolvedBoard(
  solvedTiles: Array<WireTile | null>,
  circuits: SignalCircuit[],
  size: number,
  random: RandomSource,
): { tiles: Array<WireTile | null>; moves: number[] } | null {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    let tiles = [...solvedTiles];
    let previousBlank: number | null = null;
    const moves: number[] = [];
    const seen = new Set([arrangementKey(tiles)]);
    const moveTarget = size === 3 ? 20 + random.integer(11) : 65 + random.integer(31);

    for (let move = 0; move < moveTarget; move += 1) {
      const blankIndex = findBlank(tiles);
      const candidates = neighbours(blankIndex, size)
        .map(({ index }) => index)
        .filter((tileIndex) => tileIndex !== previousBlank);
      const unseen = candidates.filter((tileIndex) =>
        !seen.has(arrangementKey(applyShuffleMove(tiles, tileIndex, size))),
      );
      const tileIndex = random.pick(unseen.length > 0 ? unseen : candidates);

      moves.push(blankIndex);
      previousBlank = blankIndex;
      tiles = applyShuffleMove(tiles, tileIndex, size);
      seen.add(arrangementKey(tiles));
    }

    if (
      noCircuitsPowered(tiles, circuits, size) &&
      !isOneMoveFromSolved(tiles, circuits, size)
    ) {
      return { tiles, moves };
    }
  }
  return null;
}

export function reverseShuffle(
  initialTiles: Array<WireTile | null>,
  shuffleMoves: number[],
  size = Math.sqrt(initialTiles.length),
): Array<WireTile | null> {
  let tiles = [...initialTiles];
  for (const previousBlankIndex of [...shuffleMoves].reverse()) {
    tiles = applyShuffleMove(tiles, previousBlankIndex, size);
  }
  return tiles;
}

export function createPuzzle(
  seed: number,
  difficulty: Difficulty = 'standard',
): PuzzleDefinition {
  const random = createSeededRandom(seed);
  const size = difficulty === 'hard' ? 5 : 3;
  const circuitCount = difficulty === 'hard' ? 2 : 1;

  for (let attempt = 0; attempt < 300; attempt += 1) {
    const blockedCells = new Set<number>();
    const circuits: SignalCircuit[] = [];

    for (let circuitIndex = 0; circuitIndex < circuitCount; circuitIndex += 1) {
      const endpoints = chooseEndpoints(random, size, blockedCells);
      if (!endpoints) {
        break;
      }
      const solutionPath = generatePath(
        endpoints.source,
        endpoints.receiver,
        random,
        size,
        blockedCells,
      );
      if (!solutionPath) {
        break;
      }
      solutionPath.forEach((cell) => blockedCells.add(cell));
      circuits.push({
        ...endpoints,
        signalColor: SIGNAL_COLORS[circuitIndex] as SignalColor,
        solutionPath,
      });
    }

    if (circuits.length !== circuitCount) {
      continue;
    }

    const solvedTiles = createSolvedTiles(circuits, size, random);
    if (!allCircuitsPowered(solvedTiles, circuits, size)) {
      continue;
    }
    const shuffled = shuffleSolvedBoard(solvedTiles, circuits, size, random);
    if (!shuffled) {
      continue;
    }

    return {
      difficulty,
      size,
      seed,
      circuits,
      solvedTiles,
      initialTiles: shuffled.tiles,
      shuffleMoves: shuffled.moves,
    };
  }

  throw new Error(`Unable to generate a valid ${difficulty} Stack Trace puzzle.`);
}

export function isSupportedMask(mask: DirectionValue): mask is WireMask {
  return SupportedWireMasks.includes(mask as WireMask);
}
