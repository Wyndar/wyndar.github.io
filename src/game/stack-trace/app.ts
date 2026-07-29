import { neighbourIndex, neighbours, rowOf, columnOf } from './board.ts';
import {
  Direction,
  directionName,
  hasDirection,
  wireName,
  type Direction as DirectionValue,
} from './directions.ts';
import { createPuzzle } from './generator.ts';
import { createRuntimeSeed } from './random.ts';
import { createBoardState, moveTile, restartPuzzle } from './state.ts';
import type {
  BoardState,
  BorderPort,
  Difficulty,
  PuzzleDefinition,
  SignalColor,
  WireTile,
} from './types.ts';

interface GameElements {
  root: HTMLElement;
  board: HTMLElement;
  moveCount: HTMLElement;
  modeStatus: HTMLElement;
  sourceStatus: HTMLElement;
  receiverStatus: HTMLElement;
  liveStatus: HTMLElement;
  completion: HTMLElement;
  completionMoves: HTMLElement;
  restartButton: HTMLButtonElement;
  newButton: HTMLButtonElement;
  ports: HTMLElement;
  difficultyInputs: NodeListOf<HTMLInputElement>;
}

const directionKeys: Record<string, DirectionValue> = {
  ArrowUp: Direction.North,
  w: Direction.North,
  W: Direction.North,
  ArrowRight: Direction.East,
  d: Direction.East,
  D: Direction.East,
  ArrowDown: Direction.South,
  s: Direction.South,
  S: Direction.South,
  ArrowLeft: Direction.West,
  a: Direction.West,
  A: Direction.West,
};

const colorNames: Record<SignalColor, string> = {
  'signal-cyan': 'cyan',
  'signal-amber': 'amber',
};

function requireElement<T extends HTMLElement>(root: ParentNode, selector: string): T {
  const element = root.querySelector<T>(selector);
  if (!element) {
    throw new Error(`Stack Trace is missing required element: ${selector}`);
  }
  return element;
}

function collectElements(root: HTMLElement): GameElements {
  return {
    root,
    board: requireElement(root, '[data-game-board]'),
    moveCount: requireElement(root, '[data-move-count]'),
    modeStatus: requireElement(root, '[data-mode-status]'),
    sourceStatus: requireElement(root, '[data-source-status]'),
    receiverStatus: requireElement(root, '[data-receiver-status]'),
    liveStatus: requireElement(root, '[data-live-status]'),
    completion: requireElement(root, '[data-completion]'),
    completionMoves: requireElement(root, '[data-completion-moves]'),
    restartButton: requireElement(root, '[data-restart]'),
    newButton: requireElement(root, '[data-new-puzzle]'),
    ports: requireElement(root, '[data-game-ports]'),
    difficultyInputs: root.querySelectorAll<HTMLInputElement>('[data-difficulty]'),
  };
}

function createWireSegment(
  direction: DirectionValue,
  signalColor?: SignalColor,
): HTMLSpanElement {
  const segment = document.createElement('span');
  segment.className = 'stack-tile__wire';
  segment.dataset.direction = directionName(direction);
  if (signalColor) {
    segment.dataset.signal = signalColor;
  }
  segment.setAttribute('aria-hidden', 'true');
  return segment;
}

function tileLabel(
  tile: WireTile,
  index: number,
  state: BoardState,
  movable: boolean,
  size: number,
): string {
  const position = `row ${rowOf(index, size) + 1}, column ${columnOf(index, size) + 1}`;
  const activeSignals = state.energisedSignals.get(tile.id) ?? [];
  const directionalSignals = state.directionalSignals.get(tile.id);
  const signal =
    activeSignals.length > 0
      ? `${activeSignals.map((color) => colorNames[color]).join(' and ')} ${
          activeSignals.length === 1 ? 'signal' : 'signals'
        } energised`
      : 'inactive';
  const halves = directionalSignals
    ? `, ${[...directionalSignals]
        .map(
          ([direction, color]) =>
            `${directionName(direction)} half ${colorNames[color]}`,
        )
        .join(', ')}`
    : '';
  const movement = movable ? 'available to slide' : 'not adjacent to the blank';
  return `${wireName(tile.mask)} tile, ${position}, ${signal}${halves}, ${movement}`;
}

function createTileButton(
  tile: WireTile,
  index: number,
  state: BoardState,
  size: number,
  onMove: (index: number) => void,
): HTMLButtonElement {
  const movable = !state.completed && neighbours(state.blankIndex, size).some(
    (neighbour) => neighbour.index === index,
  );
  const activeSignals = state.energisedSignals.get(tile.id) ?? [];
  const directionalSignals = state.directionalSignals.get(tile.id);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'stack-tile';
  button.dataset.tileId = tile.id;
  button.dataset.tileIndex = String(index);
  button.dataset.energised = String(activeSignals.length > 0);
  if (activeSignals.length > 1) {
    button.dataset.signal = 'mixed';
  } else if (activeSignals[0]) {
    button.dataset.signal = activeSignals[0];
  }
  button.disabled = !movable;
  button.setAttribute('aria-label', tileLabel(tile, index, state, movable, size));

  for (const direction of [
    Direction.North,
    Direction.East,
    Direction.South,
    Direction.West,
  ] as const) {
    if (hasDirection(tile.mask, direction)) {
      button.append(createWireSegment(direction, directionalSignals?.get(direction)));
    }
  }

  const centre = document.createElement('span');
  centre.className = 'stack-tile__centre';
  centre.setAttribute('aria-hidden', 'true');
  button.append(centre);
  button.addEventListener('click', () => onMove(index));
  return button;
}

function createBlank(index: number, size: number): HTMLDivElement {
  const blank = document.createElement('div');
  blank.className = 'stack-blank';
  blank.dataset.blankIndex = String(index);
  blank.setAttribute('role', 'img');
  blank.setAttribute(
    'aria-label',
    `Blank cell, row ${rowOf(index, size) + 1}, column ${columnOf(index, size) + 1}`,
  );
  return blank;
}

function positionPort(element: HTMLElement, port: BorderPort, size: number): void {
  const rowPosition = ((rowOf(port.cellIndex, size) + 0.5) / size) * 100;
  const columnPosition = ((columnOf(port.cellIndex, size) + 0.5) / size) * 100;
  const direction = directionName(port.outwardDirection);

  element.dataset.direction = direction;
  element.style.removeProperty('inset');
  element.style.removeProperty('top');
  element.style.removeProperty('right');
  element.style.removeProperty('bottom');
  element.style.removeProperty('left');

  if (port.outwardDirection === Direction.North || port.outwardDirection === Direction.South) {
    element.style.left = `${columnPosition}%`;
    element.style[port.outwardDirection === Direction.North ? 'top' : 'bottom'] = '0';
  } else {
    element.style.top = `${rowPosition}%`;
    element.style[port.outwardDirection === Direction.West ? 'left' : 'right'] = '0';
  }
}

function createPort(
  kind: 'source' | 'receiver',
  color: SignalColor,
  powered: boolean,
): HTMLDivElement {
  const port = document.createElement('div');
  port.className = `stack-port stack-port--${kind}`;
  port.dataset.signal = color;
  port.dataset.powered = String(powered);
  port.setAttribute('aria-hidden', 'true');
  const label = document.createElement('span');
  label.textContent = kind === 'source' ? 'S' : 'R';
  port.append(label);
  return port;
}

function initialiseGame(root: HTMLElement): void {
  const elements = collectElements(root);
  let difficulty: Difficulty = 'standard';
  let puzzle: PuzzleDefinition = createPuzzle(createRuntimeSeed(), difficulty);
  let state = createBoardState(puzzle);

  const updateStatuses = (announcement?: string): void => {
    const activeSignals = state.transmittingCircuits.filter(Boolean).length;
    const poweredReceivers = state.poweredCircuits.filter(Boolean).length;
    const circuitCount = puzzle.circuits.length;

    elements.moveCount.textContent = String(state.moveCount);
    elements.modeStatus.textContent =
      difficulty === 'hard' ? 'Hard, 5 by 5' : 'Standard, 3 by 3';
    elements.sourceStatus.textContent =
      activeSignals === 0
        ? 'Signals interrupted'
        : `${activeSignals} of ${circuitCount} transmitting`;
    elements.receiverStatus.textContent =
      circuitCount === 1
        ? state.completed
          ? 'Receiver powered'
          : 'Receiver waiting'
        : state.completed
          ? 'Both receivers powered'
          : `${poweredReceivers} of ${circuitCount} powered`;
    elements.completion.hidden = !state.completed;
    elements.completionMoves.textContent = String(state.moveCount);
    elements.restartButton.disabled = state.moveCount === 0;
    elements.liveStatus.textContent =
      announcement ??
      `${difficulty === 'hard' ? 'Hard' : 'Standard'} puzzle ready. ${activeSignals} of ${circuitCount} signals are transmitting.`;
  };

  const renderPorts = (): void => {
    elements.ports.replaceChildren();
    puzzle.circuits.forEach((circuit, index) => {
      const source = createPort('source', circuit.signalColor, true);
      const receiver = createPort(
        'receiver',
        circuit.signalColor,
        state.poweredCircuits[index] ?? false,
      );
      elements.ports.append(source, receiver);
      positionPort(source, circuit.source, puzzle.size);
      positionPort(receiver, circuit.receiver, puzzle.size);
    });
  };

  const render = (focusIndex?: number, announcement?: string): void => {
    elements.root.dataset.difficulty = difficulty;
    elements.board.style.setProperty('--board-size', String(puzzle.size));
    elements.board.replaceChildren();
    elements.board.setAttribute(
      'aria-label',
      `Stack Trace ${difficulty} board, ${puzzle.size} by ${puzzle.size}. Blank at row ${
        rowOf(state.blankIndex, puzzle.size) + 1
      }, column ${columnOf(state.blankIndex, puzzle.size) + 1}.`,
    );

    state.tiles.forEach((tile, index) => {
      elements.board.append(
        tile
          ? createTileButton(tile, index, state, puzzle.size, handleMove)
          : createBlank(index, puzzle.size),
      );
    });

    renderPorts();
    updateStatuses(announcement);

    if (focusIndex !== undefined) {
      elements.board
        .querySelector<HTMLButtonElement>(`[data-tile-index="${focusIndex}"]`)
        ?.focus();
    }
  };

  const handleMove = (tileIndex: number): void => {
    const tile = state.tiles[tileIndex];
    const previousBlank = state.blankIndex;
    const nextState = moveTile(state, puzzle, tileIndex);
    if (nextState === state || !tile) {
      return;
    }

    state = nextState;
    const poweredReceivers = state.poweredCircuits.filter(Boolean).length;
    const announcement = state.completed
      ? `All connections complete in ${state.moveCount} ${
          state.moveCount === 1 ? 'move' : 'moves'
        }.`
      : `Move ${state.moveCount}. ${poweredReceivers} of ${puzzle.circuits.length} receivers powered.`;
    render(previousBlank, announcement);
  };

  const createNewPuzzle = (announcement: string): void => {
    puzzle = createPuzzle(createRuntimeSeed(), difficulty);
    state = createBoardState(puzzle);
    render(undefined, announcement);
    elements.board.focus();
  };

  elements.restartButton.addEventListener('click', () => {
    state = restartPuzzle(puzzle);
    render(undefined, 'Puzzle restarted. Move count reset to zero.');
    elements.board.focus();
  });

  elements.newButton.addEventListener('click', () => {
    createNewPuzzle('New puzzle generated. Move count is zero.');
  });

  elements.difficultyInputs.forEach((input) => {
    input.addEventListener('change', () => {
      if (!input.checked || (input.value !== 'standard' && input.value !== 'hard')) {
        return;
      }
      difficulty = input.value;
      createNewPuzzle(
        `${difficulty === 'hard' ? 'Hard' : 'Standard'} mode selected. New puzzle generated.`,
      );
    });
  });

  elements.board.addEventListener('keydown', (event) => {
    const direction = directionKeys[event.key];
    if (direction === undefined || state.completed) {
      return;
    }

    event.preventDefault();
    const tileIndex = neighbourIndex(state.blankIndex, direction, puzzle.size);
    if (tileIndex !== null) {
      handleMove(tileIndex);
    }
  });

  root.dataset.ready = 'true';
  render();
}

for (const root of document.querySelectorAll<HTMLElement>('[data-stack-trace-game]')) {
  try {
    initialiseGame(root);
  } catch (error) {
    root.dataset.error = 'true';
    const status = root.querySelector<HTMLElement>('[data-live-status]');
    if (status) {
      status.textContent =
        'Stack Trace could not initialise. Portfolio content remains available from the work index.';
    }
    console.error(error);
  }
}
