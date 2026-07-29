import {
  areAdjacent,
  findBlank,
  neighbourIndex,
  swapWithBlank,
} from './board.ts';
import {
  CardinalDirections,
  hasDirection,
  type Direction as DirectionValue,
} from './directions.ts';
import { solveSignal, tilesConnect } from './signal.ts';
import type {
  BoardState,
  PuzzleDefinition,
  SignalColor,
  SignalResult,
  WireTile,
} from './types.ts';

function distanceThroughDirection(
  signal: SignalResult,
  puzzle: PuzzleDefinition,
  circuitIndex: number,
  tiles: Array<WireTile | null>,
  tileIndex: number,
  direction: DirectionValue,
): number {
  const circuit = puzzle.circuits[circuitIndex];
  const tile = tiles[tileIndex];
  if (!circuit || !tile) {
    return Number.POSITIVE_INFINITY;
  }
  if (
    circuit.source.cellIndex === tileIndex &&
    circuit.source.outwardDirection === direction
  ) {
    return -1;
  }

  const adjacentIndex = neighbourIndex(tileIndex, direction, puzzle.size);
  if (adjacentIndex === null) {
    return Number.POSITIVE_INFINITY;
  }
  const adjacentTile = tiles[adjacentIndex];
  if (!adjacentTile || !tilesConnect(tile.mask, direction, adjacentTile.mask)) {
    return Number.POSITIVE_INFINITY;
  }
  return signal.distances.get(adjacentTile.id) ?? Number.POSITIVE_INFINITY;
}

export function resolveDirectionalSignals(
  tiles: Array<WireTile | null>,
  puzzle: PuzzleDefinition,
  signals: SignalResult[],
): Map<string, Map<DirectionValue, SignalColor>> {
  const result = new Map<string, Map<DirectionValue, SignalColor>>();

  tiles.forEach((tile, tileIndex) => {
    if (!tile) {
      return;
    }
    const activeCircuitIndices = signals.flatMap((signal, circuitIndex) =>
      signal.energisedTileIds.has(tile.id) ? [circuitIndex] : [],
    );
    if (activeCircuitIndices.length === 0) {
      return;
    }

    const wireDirections = CardinalDirections.filter((direction) =>
      hasDirection(tile.mask, direction),
    );
    const directionalColors = new Map<DirectionValue, SignalColor>();
    const orderedByDistance = [...activeCircuitIndices].sort(
      (first, second) =>
        (signals[first]?.distances.get(tile.id) ?? Number.POSITIVE_INFINITY) -
        (signals[second]?.distances.get(tile.id) ?? Number.POSITIVE_INFINITY),
    );
    const nearestDistance =
      signals[orderedByDistance[0] as number]?.distances.get(tile.id) ??
      Number.POSITIVE_INFINITY;
    const nearestCircuits = orderedByDistance.filter(
      (circuitIndex) => signals[circuitIndex]?.distances.get(tile.id) === nearestDistance,
    );

    if (nearestCircuits.length === 1) {
      const color = puzzle.circuits[nearestCircuits[0] as number]?.signalColor;
      if (color) {
        wireDirections.forEach((direction) => directionalColors.set(direction, color));
      }
    } else {
      const firstCircuit = nearestCircuits[0] as number;
      const secondCircuit = nearestCircuits[1] as number;
      const firstColor = puzzle.circuits[firstCircuit]?.signalColor;
      const secondColor = puzzle.circuits[secondCircuit]?.signalColor;
      let firstAssignments = 0;
      let secondAssignments = 0;

      if (firstColor && secondColor) {
        wireDirections.forEach((direction) => {
          const firstDistance = distanceThroughDirection(
            signals[firstCircuit] as SignalResult,
            puzzle,
            firstCircuit,
            tiles,
            tileIndex,
            direction,
          );
          const secondDistance = distanceThroughDirection(
            signals[secondCircuit] as SignalResult,
            puzzle,
            secondCircuit,
            tiles,
            tileIndex,
            direction,
          );

          if (
            firstDistance < secondDistance ||
            (firstDistance === secondDistance && firstAssignments <= secondAssignments)
          ) {
            directionalColors.set(direction, firstColor);
            firstAssignments += 1;
          } else {
            directionalColors.set(direction, secondColor);
            secondAssignments += 1;
          }
        });
      }
    }

    if (directionalColors.size > 0) {
      result.set(tile.id, directionalColors);
    }
  });

  return result;
}

function withSignal(
  tiles: BoardState['tiles'],
  puzzle: PuzzleDefinition,
  moveCount: number,
): BoardState {
  const signals = puzzle.circuits.map((circuit) =>
    solveSignal(
      tiles,
      circuit.source,
      circuit.receiver,
      puzzle.size,
    ),
  );
  const directionalSignals = resolveDirectionalSignals(tiles, puzzle, signals);
  const energisedSignals = new Map<
    string,
    Array<(typeof puzzle.circuits)[number]['signalColor']>
  >();
  directionalSignals.forEach((directions, tileId) => {
    const directionColors = new Set(directions.values());
    energisedSignals.set(
      tileId,
      puzzle.circuits.flatMap(({ signalColor }) =>
        directionColors.has(signalColor) ? [signalColor] : [],
      ),
    );
  });
  const transmittingCircuits = signals.map((signal) => signal.energisedTileIds.size > 0);
  const poweredCircuits = signals.map((signal) => signal.receiverPowered);
  const receiverPowered = poweredCircuits.every(Boolean);
  return {
    tiles,
    blankIndex: findBlank(tiles),
    moveCount,
    energisedTileIds: new Set(energisedSignals.keys()),
    energisedSignals,
    directionalSignals,
    transmittingCircuits,
    poweredCircuits,
    receiverPowered,
    completed: receiverPowered,
  };
}

export function createBoardState(puzzle: PuzzleDefinition): BoardState {
  return withSignal([...puzzle.initialTiles], puzzle, 0);
}

export function moveTile(
  state: BoardState,
  puzzle: PuzzleDefinition,
  tileIndex: number,
): BoardState {
  if (
    state.completed ||
    !areAdjacent(state.blankIndex, tileIndex, puzzle.size) ||
    state.tiles[tileIndex] === null
  ) {
    return state;
  }

  return withSignal(
    swapWithBlank(state.tiles, tileIndex, puzzle.size),
    puzzle,
    state.moveCount + 1,
  );
}

export function restartPuzzle(puzzle: PuzzleDefinition): BoardState {
  return createBoardState(puzzle);
}
