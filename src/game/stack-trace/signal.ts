import { Direction, hasDirection, opposite, type Direction as DirectionValue } from './directions.ts';
import { neighbourIndex } from './board.ts';
import type { BorderPort, SignalResult, WireTile } from './types.ts';

export function tilesConnect(
  currentMask: DirectionValue,
  directionToNeighbour: DirectionValue,
  neighbourMask: DirectionValue,
): boolean {
  return (
    hasDirection(currentMask, directionToNeighbour) &&
    hasDirection(neighbourMask, opposite(directionToNeighbour))
  );
}

export function solveSignal(
  tiles: Array<WireTile | null>,
  source: BorderPort,
  receiver: BorderPort,
  size = Math.sqrt(tiles.length),
): SignalResult {
  const energisedTileIds = new Set<string>();
  const distances = new Map<string, number>();
  const sourceTile = tiles[source.cellIndex];

  if (
    !sourceTile ||
    !hasDirection(sourceTile.mask, source.outwardDirection)
  ) {
    return { energisedTileIds, distances, receiverPowered: false };
  }

  const queue = [source.cellIndex];
  const distanceByIndex = new Map<number, number>([[source.cellIndex, 0]]);

  while (queue.length > 0) {
    const currentIndex = queue.shift();
    if (currentIndex === undefined) {
      continue;
    }

    const currentTile = tiles[currentIndex];
    if (!currentTile) {
      continue;
    }

    energisedTileIds.add(currentTile.id);
    distances.set(currentTile.id, distanceByIndex.get(currentIndex) ?? 0);

    for (const direction of [
      Direction.North,
      Direction.East,
      Direction.South,
      Direction.West,
    ] as const) {
      const adjacentIndex = neighbourIndex(currentIndex, direction, size);
      if (adjacentIndex === null || distanceByIndex.has(adjacentIndex)) {
        continue;
      }

      const adjacentTile = tiles[adjacentIndex];
      if (adjacentTile && tilesConnect(currentTile.mask, direction, adjacentTile.mask)) {
        distanceByIndex.set(adjacentIndex, (distanceByIndex.get(currentIndex) ?? 0) + 1);
        queue.push(adjacentIndex);
      }
    }
  }

  const receiverTile = tiles[receiver.cellIndex];
  const receiverPowered = Boolean(
    receiverTile &&
      energisedTileIds.has(receiverTile.id) &&
      hasDirection(receiverTile.mask, receiver.outwardDirection),
  );

  return { energisedTileIds, distances, receiverPowered };
}
