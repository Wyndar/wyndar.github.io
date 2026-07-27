import { neighbourIndex, rowOf, columnOf } from './board.ts';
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
import type { BoardState, BorderPort, PuzzleDefinition, WireTile } from './types.ts';

interface GameElements {
  root: HTMLElement;
  board: HTMLElement;
  moveCount: HTMLElement;
  sourceStatus: HTMLElement;
  receiverStatus: HTMLElement;
  liveStatus: HTMLElement;
  completion: HTMLElement;
  completionMoves: HTMLElement;
  restartButton: HTMLButtonElement;
  newButton: HTMLButtonElement;
  sourcePort: HTMLElement;
  receiverPort: HTMLElement;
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
    sourceStatus: requireElement(root, '[data-source-status]'),
    receiverStatus: requireElement(root, '[data-receiver-status]'),
    liveStatus: requireElement(root, '[data-live-status]'),
    completion: requireElement(root, '[data-completion]'),
    completionMoves: requireElement(root, '[data-completion-moves]'),
    restartButton: requireElement(root, '[data-restart]'),
    newButton: requireElement(root, '[data-new-puzzle]'),
    sourcePort: requireElement(root, '[data-source-port]'),
    receiverPort: requireElement(root, '[data-receiver-port]'),
  };
}

function createWireSegment(direction: DirectionValue): HTMLSpanElement {
  const segment = document.createElement('span');
  segment.className = 'stack-tile__wire';
  segment.dataset.direction = directionName(direction);
  segment.setAttribute('aria-hidden', 'true');
  return segment;
}

function tileLabel(
  tile: WireTile,
  index: number,
  state: BoardState,
  movable: boolean,
): string {
  const position = `row ${rowOf(index) + 1}, column ${columnOf(index) + 1}`;
  const signal = state.energisedTileIds.has(tile.id) ? 'energised' : 'inactive';
  const movement = movable ? 'available to slide' : 'not adjacent to the blank';
  return `${wireName(tile.mask)} tile, ${position}, ${signal}, ${movement}`;
}

function createTileButton(
  tile: WireTile,
  index: number,
  state: BoardState,
  onMove: (index: number) => void,
): HTMLButtonElement {
  const movable =
    !state.completed &&
    neighbourIndex(state.blankIndex, Direction.North) === index ||
    (!state.completed && neighbourIndex(state.blankIndex, Direction.East) === index) ||
    (!state.completed && neighbourIndex(state.blankIndex, Direction.South) === index) ||
    (!state.completed && neighbourIndex(state.blankIndex, Direction.West) === index);
  const energised = state.energisedTileIds.has(tile.id);
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'stack-tile';
  button.dataset.tileId = tile.id;
  button.dataset.tileIndex = String(index);
  button.dataset.energised = String(energised);
  button.disabled = !movable;
  button.setAttribute('aria-label', tileLabel(tile, index, state, movable));

  for (const direction of [
    Direction.North,
    Direction.East,
    Direction.South,
    Direction.West,
  ] as const) {
    if (hasDirection(tile.mask, direction)) {
      button.append(createWireSegment(direction));
    }
  }

  const centre = document.createElement('span');
  centre.className = 'stack-tile__centre';
  centre.setAttribute('aria-hidden', 'true');
  button.append(centre);
  button.addEventListener('click', () => onMove(index));
  return button;
}

function createBlank(index: number): HTMLDivElement {
  const blank = document.createElement('div');
  blank.className = 'stack-blank';
  blank.dataset.blankIndex = String(index);
  blank.setAttribute('role', 'img');
  blank.setAttribute(
    'aria-label',
    `Blank cell, row ${rowOf(index) + 1}, column ${columnOf(index) + 1}`,
  );
  return blank;
}

function positionPort(element: HTMLElement, port: BorderPort): void {
  const rowPosition = ((rowOf(port.cellIndex) + 0.5) / 3) * 100;
  const columnPosition = ((columnOf(port.cellIndex) + 0.5) / 3) * 100;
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

function initialiseGame(root: HTMLElement): void {
  const elements = collectElements(root);
  let puzzle: PuzzleDefinition = createPuzzle(createRuntimeSeed());
  let state = createBoardState(puzzle);

  const updateStatuses = (announcement?: string): void => {
    elements.moveCount.textContent = String(state.moveCount);
    elements.sourceStatus.textContent =
      state.energisedTileIds.size > 0 ? 'Signal transmitting' : 'Signal interrupted';
    elements.receiverStatus.textContent = state.receiverPowered
      ? 'Receiver powered'
      : 'Receiver waiting';
    elements.completion.hidden = !state.completed;
    elements.completionMoves.textContent = String(state.moveCount);
    elements.restartButton.disabled = state.moveCount === 0;
    elements.liveStatus.textContent =
      announcement ??
      `Puzzle ready. ${state.energisedTileIds.size} ${
        state.energisedTileIds.size === 1 ? 'tile is' : 'tiles are'
      } energised.`;
  };

  const render = (focusIndex?: number, announcement?: string): void => {
    elements.board.replaceChildren();
    elements.board.setAttribute(
      'aria-label',
      `Stack Trace board. Blank at row ${rowOf(state.blankIndex) + 1}, column ${
        columnOf(state.blankIndex) + 1
      }.`,
    );

    state.tiles.forEach((tile, index) => {
      elements.board.append(
        tile ? createTileButton(tile, index, state, handleMove) : createBlank(index),
      );
    });

    positionPort(elements.sourcePort, puzzle.source);
    positionPort(elements.receiverPort, puzzle.receiver);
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
    const announcement = state.completed
      ? `Connection complete in ${state.moveCount} ${
          state.moveCount === 1 ? 'move' : 'moves'
        }. Receiver powered.`
      : `Move ${state.moveCount}. ${state.energisedTileIds.size} ${
          state.energisedTileIds.size === 1 ? 'tile is' : 'tiles are'
        } energised. Receiver waiting.`;
    render(previousBlank, announcement);
  };

  elements.restartButton.addEventListener('click', () => {
    state = restartPuzzle(puzzle);
    render(undefined, 'Puzzle restarted. Move count reset to zero.');
    elements.board.focus();
  });

  elements.newButton.addEventListener('click', () => {
    puzzle = createPuzzle(createRuntimeSeed());
    state = createBoardState(puzzle);
    render(undefined, 'New puzzle generated. Move count is zero.');
    elements.board.focus();
  });

  elements.board.addEventListener('keydown', (event) => {
    const direction = directionKeys[event.key];
    if (direction === undefined || state.completed) {
      return;
    }

    event.preventDefault();
    const tileIndex = neighbourIndex(state.blankIndex, direction);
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
