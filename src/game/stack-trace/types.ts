import type { Direction, WireMask } from './directions.ts';

export interface BorderPort {
  cellIndex: number;
  outwardDirection: Direction;
}

export interface WireTile {
  id: string;
  mask: WireMask;
}

export interface PuzzleDefinition {
  size: 3;
  seed: number;
  source: BorderPort;
  receiver: BorderPort;
  signalColor: 'signal-cyan';
  solvedTiles: Array<WireTile | null>;
  initialTiles: Array<WireTile | null>;
  solutionPath: number[];
  shuffleMoves: number[];
}

export interface SignalResult {
  energisedTileIds: Set<string>;
  receiverPowered: boolean;
}

export interface BoardState {
  tiles: Array<WireTile | null>;
  blankIndex: number;
  moveCount: number;
  energisedTileIds: Set<string>;
  receiverPowered: boolean;
  completed: boolean;
}
