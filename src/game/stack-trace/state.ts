import { areAdjacent, findBlank, swapWithBlank } from './board.ts';
import { solveSignal } from './signal.ts';
import type { BoardState, PuzzleDefinition } from './types.ts';

function withSignal(
  tiles: BoardState['tiles'],
  puzzle: PuzzleDefinition,
  moveCount: number,
): BoardState {
  const signal = solveSignal(tiles, puzzle.source, puzzle.receiver);
  return {
    tiles,
    blankIndex: findBlank(tiles),
    moveCount,
    energisedTileIds: signal.energisedTileIds,
    receiverPowered: signal.receiverPowered,
    completed: signal.receiverPowered,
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
    !areAdjacent(state.blankIndex, tileIndex) ||
    state.tiles[tileIndex] === null
  ) {
    return state;
  }

  return withSignal(swapWithBlank(state.tiles, tileIndex), puzzle, state.moveCount + 1);
}

export function restartPuzzle(puzzle: PuzzleDefinition): BoardState {
  return createBoardState(puzzle);
}
