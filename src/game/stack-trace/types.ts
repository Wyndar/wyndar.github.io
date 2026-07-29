import type { Direction, WireMask } from './directions.ts';

export type Difficulty = 'standard' | 'hard';
export type SignalColor = 'signal-cyan' | 'signal-amber';

export interface BorderPort {
  cellIndex: number;
  outwardDirection: Direction;
}

export interface WireTile {
  id: string;
  mask: WireMask;
}

export interface SignalCircuit {
  source: BorderPort;
  receiver: BorderPort;
  signalColor: SignalColor;
  solutionPath: number[];
}

export interface PuzzleDefinition {
  difficulty: Difficulty;
  size: 3 | 5;
  seed: number;
  circuits: SignalCircuit[];
  solvedTiles: Array<WireTile | null>;
  initialTiles: Array<WireTile | null>;
  shuffleMoves: number[];
}

export interface SignalResult {
  energisedTileIds: Set<string>;
  distances: Map<string, number>;
  receiverPowered: boolean;
}

export interface BoardState {
  tiles: Array<WireTile | null>;
  blankIndex: number;
  moveCount: number;
  energisedTileIds: Set<string>;
  energisedSignals: Map<string, SignalColor[]>;
  directionalSignals: Map<string, Map<Direction, SignalColor>>;
  transmittingCircuits: boolean[];
  poweredCircuits: boolean[];
  receiverPowered: boolean;
  completed: boolean;
}
