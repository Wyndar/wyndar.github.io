export const Direction = {
  None: 0,
  North: 1 << 0,
  East: 1 << 1,
  South: 1 << 2,
  West: 1 << 3,
} as const;

export type Direction = (typeof Direction)[keyof typeof Direction];

export const CardinalDirections = [
  Direction.North,
  Direction.East,
  Direction.South,
  Direction.West,
] as const;

export const WireMasks = {
  Horizontal: Direction.East | Direction.West,
  Vertical: Direction.North | Direction.South,
  CornerNE: Direction.North | Direction.East,
  CornerES: Direction.East | Direction.South,
  CornerSW: Direction.South | Direction.West,
  CornerWN: Direction.West | Direction.North,
} as const;

export type WireMask = (typeof WireMasks)[keyof typeof WireMasks];

export const SupportedWireMasks = Object.values(WireMasks);

export function opposite(direction: Direction): Direction {
  switch (direction) {
    case Direction.North:
      return Direction.South;
    case Direction.East:
      return Direction.West;
    case Direction.South:
      return Direction.North;
    case Direction.West:
      return Direction.East;
    default:
      return Direction.None;
  }
}

export function hasDirection(mask: Direction, direction: Direction): boolean {
  return direction !== Direction.None && (mask & direction) === direction;
}

export function directionName(direction: Direction): string {
  switch (direction) {
    case Direction.North:
      return 'north';
    case Direction.East:
      return 'east';
    case Direction.South:
      return 'south';
    case Direction.West:
      return 'west';
    default:
      return 'none';
  }
}

export function wireName(mask: Direction): string {
  const entry = Object.entries(WireMasks).find(([, value]) => value === mask);
  return entry?.[0].replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase() ?? 'unknown wire';
}
