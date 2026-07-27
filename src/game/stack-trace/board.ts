import { CardinalDirections, Direction, opposite, type Direction as DirectionValue } from './directions.ts';
import type { WireTile } from './types.ts';

export const BOARD_SIZE = 3;
export const CELL_COUNT = BOARD_SIZE * BOARD_SIZE;

export function rowOf(index: number): number {
  return Math.floor(index / BOARD_SIZE);
}

export function columnOf(index: number): number {
  return index % BOARD_SIZE;
}

export function indexOf(row: number, column: number): number | null {
  if (row < 0 || row >= BOARD_SIZE || column < 0 || column >= BOARD_SIZE) {
    return null;
  }
  return row * BOARD_SIZE + column;
}

export function neighbourIndex(index: number, direction: DirectionValue): number | null {
  const row = rowOf(index);
  const column = columnOf(index);

  switch (direction) {
    case Direction.North:
      return indexOf(row - 1, column);
    case Direction.East:
      return indexOf(row, column + 1);
    case Direction.South:
      return indexOf(row + 1, column);
    case Direction.West:
      return indexOf(row, column - 1);
    default:
      return null;
  }
}

export function neighbours(index: number): Array<{ index: number; direction: DirectionValue }> {
  return CardinalDirections.flatMap((direction) => {
    const neighbour = neighbourIndex(index, direction);
    return neighbour === null ? [] : [{ index: neighbour, direction }];
  });
}

export function directionBetween(fromIndex: number, toIndex: number): DirectionValue {
  return (
    neighbours(fromIndex).find(({ index }) => index === toIndex)?.direction ?? Direction.None
  );
}

export function areAdjacent(firstIndex: number, secondIndex: number): boolean {
  return directionBetween(firstIndex, secondIndex) !== Direction.None;
}

export function findBlank(tiles: Array<WireTile | null>): number {
  const blankIndex = tiles.findIndex((tile) => tile === null);
  if (blankIndex < 0) {
    throw new Error('Board must contain one blank cell.');
  }
  return blankIndex;
}

export function swapWithBlank(
  tiles: Array<WireTile | null>,
  tileIndex: number,
): Array<WireTile | null> {
  const blankIndex = findBlank(tiles);
  if (!areAdjacent(blankIndex, tileIndex) || tiles[tileIndex] === null) {
    return [...tiles];
  }

  const nextTiles = [...tiles];
  [nextTiles[blankIndex], nextTiles[tileIndex]] = [
    nextTiles[tileIndex] as WireTile,
    null,
  ];
  return nextTiles;
}

export function arrangementKey(tiles: Array<WireTile | null>): string {
  return tiles.map((tile) => tile?.id ?? '_').join('|');
}

export function reverseDirection(direction: DirectionValue): DirectionValue {
  return opposite(direction);
}
