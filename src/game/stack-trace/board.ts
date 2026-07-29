import { CardinalDirections, Direction, opposite, type Direction as DirectionValue } from './directions.ts';
import type { WireTile } from './types.ts';

export function rowOf(index: number, size = 3): number {
  return Math.floor(index / size);
}

export function columnOf(index: number, size = 3): number {
  return index % size;
}

export function indexOf(row: number, column: number, size = 3): number | null {
  if (row < 0 || row >= size || column < 0 || column >= size) {
    return null;
  }
  return row * size + column;
}

export function neighbourIndex(
  index: number,
  direction: DirectionValue,
  size = 3,
): number | null {
  const row = rowOf(index, size);
  const column = columnOf(index, size);

  switch (direction) {
    case Direction.North:
      return indexOf(row - 1, column, size);
    case Direction.East:
      return indexOf(row, column + 1, size);
    case Direction.South:
      return indexOf(row + 1, column, size);
    case Direction.West:
      return indexOf(row, column - 1, size);
    default:
      return null;
  }
}

export function neighbours(
  index: number,
  size = 3,
): Array<{ index: number; direction: DirectionValue }> {
  return CardinalDirections.flatMap((direction) => {
    const neighbour = neighbourIndex(index, direction, size);
    return neighbour === null ? [] : [{ index: neighbour, direction }];
  });
}

export function directionBetween(fromIndex: number, toIndex: number, size = 3): DirectionValue {
  return (
    neighbours(fromIndex, size).find(({ index }) => index === toIndex)?.direction ?? Direction.None
  );
}

export function areAdjacent(firstIndex: number, secondIndex: number, size = 3): boolean {
  return directionBetween(firstIndex, secondIndex, size) !== Direction.None;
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
  size = Math.sqrt(tiles.length),
): Array<WireTile | null> {
  const blankIndex = findBlank(tiles);
  if (!areAdjacent(blankIndex, tileIndex, size) || tiles[tileIndex] === null) {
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
