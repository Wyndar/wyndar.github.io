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
): SignalResult {
  const energisedTileIds = new Set<string>();
  const sourceTile = tiles[source.cellIndex];

  if (!sourceTile || !hasDirection(sourceTile.mask, source.outwardDirection)) {
    return { energisedTileIds, receiverPowered: false };
  }

  const queue = [source.cellIndex];
  const visited = new Set<number>();

  while (queue.length > 0) {
    const currentIndex = queue.shift();
    if (currentIndex === undefined || visited.has(currentIndex)) {
      continue;
    }

    const currentTile = tiles[currentIndex];
    if (!currentTile) {
      continue;
    }

    visited.add(currentIndex);
    energisedTileIds.add(currentTile.id);

    for (const direction of [
      Direction.North,
      Direction.East,
      Direction.South,
      Direction.West,
    ] as const) {
      const adjacentIndex = neighbourIndex(currentIndex, direction);
      if (adjacentIndex === null || visited.has(adjacentIndex)) {
        continue;
      }

      const adjacentTile = tiles[adjacentIndex];
      if (adjacentTile && tilesConnect(currentTile.mask, direction, adjacentTile.mask)) {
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

  return { energisedTileIds, receiverPowered };
}
