import {
  Direction,
  SupportedWireMasks,
  WireMasks,
  opposite,
} from '../../src/game/stack-trace/directions.ts';
import {
  arrangementKey,
  areAdjacent,
  findBlank,
  neighbours,
  swapWithBlank,
} from '../../src/game/stack-trace/board.ts';
import {
  createPuzzle,
  isSupportedMask,
  reverseShuffle,
} from '../../src/game/stack-trace/generator.ts';
import { solveSignal, tilesConnect } from '../../src/game/stack-trace/signal.ts';
import {
  createBoardState,
  moveTile,
  resolveDirectionalSignals,
  restartPuzzle,
} from '../../src/game/stack-trace/state.ts';
import type {
  BorderPort,
  PuzzleDefinition,
  WireTile,
} from '../../src/game/stack-trace/types.ts';

let passedTests = 0;

function describe(name: string, run: () => void): void {
  console.log(`\n${name}`);
  run();
}

function test(name: string, run: () => void): void {
  run();
  passedTests += 1;
  console.log(`  ✓ ${name}`);
}

const assert = {
  equal<T>(actual: T, expected: T): void {
    if (!Object.is(actual, expected)) {
      throw new Error(`Expected ${String(expected)}, received ${String(actual)}.`);
    }
  },
  notEqual<T>(actual: T, expected: T): void {
    if (Object.is(actual, expected)) {
      throw new Error(`Expected values to differ, but both were ${String(actual)}.`);
    }
  },
  deepEqual(actual: unknown, expected: unknown): void {
    const actualJson = JSON.stringify(actual);
    const expectedJson = JSON.stringify(expected);
    if (actualJson !== expectedJson) {
      throw new Error(`Expected ${expectedJson}, received ${actualJson}.`);
    }
  },
  ok(value: unknown): void {
    if (!value) {
      throw new Error(`Expected a truthy value, received ${String(value)}.`);
    }
  },
};

const source: BorderPort = {
  cellIndex: 3,
  outwardDirection: Direction.West,
};
const receiver: BorderPort = {
  cellIndex: 5,
  outwardDirection: Direction.East,
};

function tile(id: string, mask: (typeof SupportedWireMasks)[number]): WireTile {
  return { id, mask };
}

describe('direction bitmasks', () => {
  test('opposites map in both directions', () => {
    assert.equal(opposite(Direction.North), Direction.South);
    assert.equal(opposite(Direction.South), Direction.North);
    assert.equal(opposite(Direction.East), Direction.West);
    assert.equal(opposite(Direction.West), Direction.East);
  });

  test('straight and corner masks expose the expected bits', () => {
    assert.equal(WireMasks.Horizontal, Direction.West | Direction.East);
    assert.equal(WireMasks.Vertical, Direction.North | Direction.South);
    assert.equal(WireMasks.CornerNE, Direction.North | Direction.East);
    assert.equal(WireMasks.CornerES, Direction.East | Direction.South);
    assert.equal(WireMasks.CornerSW, Direction.South | Direction.West);
    assert.equal(WireMasks.CornerWN, Direction.West | Direction.North);
  });
});

describe('connectivity and signal propagation', () => {
  test('matching connectors connect while one-sided and non-facing connectors do not', () => {
    assert.equal(
      tilesConnect(WireMasks.Horizontal, Direction.East, WireMasks.Horizontal),
      true,
    );
    assert.equal(
      tilesConnect(WireMasks.Horizontal, Direction.East, WireMasks.Vertical),
      false,
    );
    assert.equal(
      tilesConnect(WireMasks.CornerWN, Direction.North, WireMasks.CornerNE),
      false,
    );
  });

  test('a straight source-to-receiver network energises and powers correctly', () => {
    const tiles: Array<WireTile | null> = [
      null,
      tile('d1', WireMasks.Vertical),
      tile('d2', WireMasks.CornerES),
      tile('a', WireMasks.Horizontal),
      tile('b', WireMasks.Horizontal),
      tile('c', WireMasks.Horizontal),
      tile('d3', WireMasks.CornerWN),
      tile('d4', WireMasks.Vertical),
      tile('d5', WireMasks.CornerSW),
    ];
    const signal = solveSignal(tiles, source, receiver);

    assert.equal(signal.receiverPowered, true);
    assert.deepEqual([...signal.energisedTileIds], ['a', 'b', 'c']);
    assert.deepEqual([...signal.distances], [
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ]);
  });

  test('source and receiver require the correct outward-facing edge', () => {
    const wrongSource = [
      null,
      tile('d1', WireMasks.Vertical),
      tile('d2', WireMasks.CornerES),
      tile('a', WireMasks.Vertical),
      tile('b', WireMasks.Horizontal),
      tile('c', WireMasks.Horizontal),
      tile('d3', WireMasks.CornerWN),
      tile('d4', WireMasks.Vertical),
      tile('d5', WireMasks.CornerSW),
    ];
    assert.equal(solveSignal(wrongSource, source, receiver).receiverPowered, false);

    const wrongReceiver = [...wrongSource];
    wrongReceiver[3] = tile('a', WireMasks.Horizontal);
    wrongReceiver[5] = tile('c', WireMasks.Vertical);
    assert.equal(solveSignal(wrongReceiver, source, receiver).receiverPowered, false);
  });

  test('corner paths propagate, disconnected tiles stay inactive, and loops terminate', () => {
    const cornerSource: BorderPort = {
      cellIndex: 0,
      outwardDirection: Direction.West,
    };
    const cornerReceiver: BorderPort = {
      cellIndex: 8,
      outwardDirection: Direction.East,
    };
    const tiles: Array<WireTile | null> = [
      tile('a', WireMasks.CornerSW),
      tile('x', WireMasks.CornerES),
      null,
      tile('b', WireMasks.Vertical),
      tile('loop-a', WireMasks.CornerES),
      tile('loop-b', WireMasks.CornerSW),
      tile('c', WireMasks.CornerNE),
      tile('d', WireMasks.Horizontal),
      tile('e', WireMasks.Horizontal),
    ];
    const signal = solveSignal(tiles, cornerSource, cornerReceiver);

    assert.equal(signal.receiverPowered, true);
    assert.equal(signal.energisedTileIds.has('x'), false);
    assert.deepEqual([...signal.energisedTileIds], ['a', 'b', 'c', 'd', 'e']);

    const loopTiles: Array<WireTile | null> = [
      tile('l1', WireMasks.CornerES),
      tile('l2', WireMasks.CornerSW),
      null,
      tile('l4', WireMasks.CornerNE),
      tile('l3', WireMasks.CornerWN),
      tile('d1', WireMasks.Horizontal),
      tile('d2', WireMasks.Vertical),
      tile('d3', WireMasks.Vertical),
      tile('d4', WireMasks.Horizontal),
    ];
    const loopSignal = solveSignal(
      loopTiles,
      { cellIndex: 0, outwardDirection: Direction.West },
      { cellIndex: 8, outwardDirection: Direction.East },
    );
    assert.equal(loopSignal.energisedTileIds.size, 0);
    assert.equal(loopSignal.receiverPowered, false);
  });
});

describe('movement and state', () => {
  const puzzle = createPuzzle(20260727);

  test('only orthogonally adjacent tiles slide and update the blank', () => {
    const blank = findBlank(puzzle.initialTiles);
    const adjacent = neighbours(blank)[0]?.index;
    assert.notEqual(adjacent, undefined);

    const diagonal = puzzle.initialTiles.findIndex(
      (entry, index) => entry && !areAdjacent(index, blank),
    );
    assert.ok(diagonal >= 0);

    const illegal = swapWithBlank(puzzle.initialTiles, diagonal);
    assert.equal(arrangementKey(illegal), arrangementKey(puzzle.initialTiles));

    const moved = swapWithBlank(puzzle.initialTiles, adjacent as number);
    assert.equal(findBlank(moved), adjacent);
  });

  test('move count increments once for legal moves and never for illegal input', () => {
    const initial = createBoardState(puzzle);
    const illegalIndex = initial.tiles.findIndex(
      (entry, index) => entry && !areAdjacent(index, initial.blankIndex),
    );
    const unchanged = moveTile(initial, puzzle, illegalIndex);
    assert.equal(unchanged, initial);
    assert.equal(unchanged.moveCount, 0);

    const legalIndex = neighbours(initial.blankIndex)[0]?.index as number;
    const moved = moveTile(initial, puzzle, legalIndex);
    assert.equal(moved.moveCount, 1);
    assert.equal(moved.blankIndex, legalIndex);
  });

  test('restart restores the generated initial arrangement', () => {
    const initial = createBoardState(puzzle);
    const legalIndex = neighbours(initial.blankIndex)[0]?.index as number;
    const moved = moveTile(initial, puzzle, legalIndex);
    const restarted = restartPuzzle(puzzle);

    assert.notEqual(arrangementKey(moved.tiles), arrangementKey(restarted.tiles));
    assert.equal(arrangementKey(restarted.tiles), arrangementKey(puzzle.initialTiles));
    assert.equal(restarted.moveCount, 0);
  });

  test('completion locks movement', () => {
    const completedPuzzle = {
      ...puzzle,
      initialTiles: puzzle.solvedTiles,
    };
    const completed = createBoardState(completedPuzzle);
    assert.equal(completed.completed, true);

    const legalIndex = neighbours(completed.blankIndex)[0]?.index as number;
    assert.equal(moveTile(completed, completedPuzzle, legalIndex), completed);
  });
});

describe('deterministic puzzle generation', () => {
  for (const seed of [1, 2, 3, 19, 100, 48879, 20260727]) {
    test(`seed ${seed} creates a verified, legal puzzle`, () => {
      const puzzle = createPuzzle(seed);
      assert.equal(puzzle.circuits.length, 1);

      for (const circuit of puzzle.circuits) {
        const solved = solveSignal(
          puzzle.solvedTiles,
          circuit.source,
          circuit.receiver,
          puzzle.size,
        );
        const shuffled = solveSignal(
          puzzle.initialTiles,
          circuit.source,
          circuit.receiver,
          puzzle.size,
        );
        const pathSet = new Set(circuit.solutionPath);

        assert.equal(solved.receiverPowered, true);
        assert.equal(shuffled.receiverPowered, false);
        assert.equal(pathSet.size, circuit.solutionPath.length);
        assert.ok(circuit.solutionPath.length >= 4 && circuit.solutionPath.length <= 6);
        assert.equal(pathSet.has(findBlank(puzzle.solvedTiles)), false);

        for (let index = 1; index < circuit.solutionPath.length; index += 1) {
          assert.equal(
            areAdjacent(
              circuit.solutionPath[index - 1] as number,
              circuit.solutionPath[index] as number,
              puzzle.size,
            ),
            true,
          );
        }

        for (const pathIndex of circuit.solutionPath) {
          assert.equal(isSupportedMask(puzzle.solvedTiles[pathIndex]?.mask ?? Direction.None), true);
        }
      }

      assert.equal(
        arrangementKey(reverseShuffle(puzzle.initialTiles, puzzle.shuffleMoves, puzzle.size)),
        arrangementKey(puzzle.solvedTiles),
      );
    });
  }

  test('the same seed reproduces the same puzzle and another seed changes it', () => {
    const first = createPuzzle(42);
    const repeated = createPuzzle(42);
    const different = createPuzzle(43);

    assert.equal(arrangementKey(first.initialTiles), arrangementKey(repeated.initialTiles));
    assert.deepEqual(first.circuits, repeated.circuits);
    assert.notEqual(
      `${arrangementKey(first.initialTiles)}:${JSON.stringify(first.circuits)}`,
      `${arrangementKey(different.initialTiles)}:${JSON.stringify(different.circuits)}`,
    );
  });

  test('every recorded shuffle step is legal and reverse restoration is exact', () => {
    const puzzle = createPuzzle(314159);
    let tiles = [...puzzle.initialTiles];

    for (const previousBlank of [...puzzle.shuffleMoves].reverse()) {
      assert.equal(areAdjacent(findBlank(tiles), previousBlank), true);
      tiles = swapWithBlank(tiles, previousBlank);
    }

    assert.equal(arrangementKey(tiles), arrangementKey(puzzle.solvedTiles));
  });
});

describe('hard mode generation', () => {
  for (const seed of [7, 42, 2026, 20260729]) {
    test(`hard seed ${seed} creates two independent, reversible signal paths`, () => {
      const puzzle = createPuzzle(seed, 'hard');
      assert.equal(puzzle.size, 5);
      assert.equal(puzzle.circuits.length, 2);
      assert.equal(puzzle.initialTiles.length, 25);
      assert.equal(puzzle.circuits[0]?.signalColor, 'signal-cyan');
      assert.equal(puzzle.circuits[1]?.signalColor, 'signal-amber');

      const occupied = new Set<number>();
      for (const circuit of puzzle.circuits) {
        assert.ok(circuit.solutionPath.length >= 7 && circuit.solutionPath.length <= 11);
        for (const pathIndex of circuit.solutionPath) {
          assert.equal(occupied.has(pathIndex), false);
          occupied.add(pathIndex);
        }
        assert.equal(
          solveSignal(
            puzzle.solvedTiles,
            circuit.source,
            circuit.receiver,
            puzzle.size,
          ).receiverPowered,
          true,
        );
        assert.equal(
          solveSignal(
            puzzle.initialTiles,
            circuit.source,
            circuit.receiver,
            puzzle.size,
          ).receiverPowered,
          false,
        );
      }

      assert.equal(
        arrangementKey(reverseShuffle(puzzle.initialTiles, puzzle.shuffleMoves, puzzle.size)),
        arrangementKey(puzzle.solvedTiles),
      );
    });
  }
});

describe('multi-source signal state', () => {
  test('an odd contested route splits only its equal-distance centre tile', () => {
    const tiles: Array<WireTile | null> = [
      null,
      tile('d1', WireMasks.Vertical),
      tile('d2', WireMasks.CornerES),
      tile('a', WireMasks.Horizontal),
      tile('b', WireMasks.Horizontal),
      tile('c', WireMasks.Horizontal),
      tile('d3', WireMasks.CornerWN),
      tile('d4', WireMasks.Vertical),
      tile('d5', WireMasks.CornerSW),
    ];
    const puzzle: PuzzleDefinition = {
      difficulty: 'hard',
      size: 3,
      seed: 1,
      circuits: [
        {
          source,
          receiver,
          signalColor: 'signal-cyan',
          solutionPath: [3, 4, 5],
        },
        {
          source: receiver,
          receiver: source,
          signalColor: 'signal-amber',
          solutionPath: [5, 4, 3],
        },
      ],
      solvedTiles: tiles,
      initialTiles: tiles,
      shuffleMoves: [],
    };

    const state = createBoardState(puzzle);
    assert.deepEqual(state.energisedSignals.get('a'), ['signal-cyan']);
    assert.deepEqual(state.energisedSignals.get('b'), ['signal-cyan', 'signal-amber']);
    assert.deepEqual(state.energisedSignals.get('c'), ['signal-amber']);
    assert.equal(
      state.directionalSignals.get('b')?.get(Direction.West),
      'signal-cyan',
    );
    assert.equal(
      state.directionalSignals.get('b')?.get(Direction.East),
      'signal-amber',
    );
    assert.deepEqual(state.transmittingCircuits, [true, true]);
    assert.deepEqual(state.poweredCircuits, [true, true]);
  });

  for (const [length, expectedCyan, expectedAmber, expectedSplit] of [
    [2, 1, 1, 0],
    [3, 1, 1, 1],
    [4, 2, 2, 0],
    [5, 2, 2, 1],
  ] as const) {
    test(`${length} contested tiles resolve to ${expectedCyan} cyan, ${expectedAmber} amber, and ${expectedSplit} split`, () => {
      const routeIndices = Array.from({ length }, (_, offset) => 10 + offset);
      const routeTiles = routeIndices.map((_, offset) =>
        tile(`route-${offset}`, WireMasks.Horizontal),
      );
      const tiles = Array.from<WireTile | null>({ length: 25 }).fill(null);
      routeIndices.forEach((tileIndex, offset) => {
        tiles[tileIndex] = routeTiles[offset] as WireTile;
      });
      const routeSource: BorderPort = {
        cellIndex: routeIndices[0] as number,
        outwardDirection: Direction.West,
      };
      const routeReceiver: BorderPort = {
        cellIndex: routeIndices[length - 1] as number,
        outwardDirection: Direction.East,
      };
      const puzzle: PuzzleDefinition = {
        difficulty: 'hard',
        size: 5,
        seed: length,
        circuits: [
          {
            source: routeSource,
            receiver: routeReceiver,
            signalColor: 'signal-cyan',
            solutionPath: routeIndices,
          },
          {
            source: routeReceiver,
            receiver: routeSource,
            signalColor: 'signal-amber',
            solutionPath: [...routeIndices].reverse(),
          },
        ],
        solvedTiles: tiles,
        initialTiles: tiles,
        shuffleMoves: [],
      };
      const signals = [
        {
          energisedTileIds: new Set(routeTiles.map(({ id }) => id)),
          distances: new Map(routeTiles.map(({ id }, index) => [id, index])),
          receiverPowered: false,
        },
        {
          energisedTileIds: new Set(routeTiles.map(({ id }) => id)),
          distances: new Map(
            routeTiles.map(({ id }, index) => [id, length - index - 1]),
          ),
          receiverPowered: false,
        },
      ];

      const resolved = resolveDirectionalSignals(tiles, puzzle, signals);
      let cyanCount = 0;
      let amberCount = 0;
      let splitCount = 0;
      resolved.forEach((directions) => {
        const colors = new Set(directions.values());
        if (colors.size === 2) {
          splitCount += 1;
        } else if (colors.has('signal-cyan')) {
          cyanCount += 1;
        } else if (colors.has('signal-amber')) {
          amberCount += 1;
        }
      });

      assert.equal(cyanCount, expectedCyan);
      assert.equal(amberCount, expectedAmber);
      assert.equal(splitCount, expectedSplit);
      if (expectedSplit === 1) {
        const middleTile = routeTiles[Math.floor(length / 2)] as WireTile;
        assert.equal(
          resolved.get(middleTile.id)?.get(Direction.West),
          'signal-cyan',
        );
        assert.equal(
          resolved.get(middleTile.id)?.get(Direction.East),
          'signal-amber',
        );
      }
    });
  }
});

console.log(`\n${passedTests} Stack Trace logic tests passed.`);
