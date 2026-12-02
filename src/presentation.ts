// Presentation helpers for the hint panel. Pure and read-only: no DOM, no I/O, inputs never changed.
// Legal moves come from the supplied rules (allowedActions); nothing here decides legality or applies a move.
import { allowedActions } from './rules.js';
import type { Board, Direction, GameState } from './rules.js';

export interface MovesView {
  allowed: Direction[];
  text: string;
}

// Which moves the player may make now, as display data.
export function describeAllowedMoves(board: Board, state: GameState): MovesView {
  const allowed = allowedActions(board, state).map((action) => action.direction);
  if (allowed.length === 0) {
    const text = state.status === 'playing' ? 'No allowed moves.' : `No allowed moves: the game is ${state.status}.`;
    return { allowed, text };
  }
  return { allowed, text: `Allowed moves: ${allowed.join(', ')}` };
}

// Where each direction leads, used only to describe the destination square.
const OFFSET: Record<Direction, { dx: number; dy: number }> = {
  north: { dx: 0, dy: -1 },
  east: { dx: 1, dy: 0 },
  south: { dx: 0, dy: 1 },
  west: { dx: -1, dy: 0 },
};

// Why a suggested direction is (or is not) allowed in the current state.
export function explainHint(board: Board, state: GameState, direction: Direction): string {
  const { allowed } = describeAllowedMoves(board, state);
  if (!allowed.includes(direction)) {
    return `${direction} is not allowed here (allowed: ${allowed.join(', ') || 'none'}).`;
  }
  const x = state.position.x + OFFSET[direction].dx;
  const y = state.position.y + OFFSET[direction].dy;
  const treasure = board.treasures.find((t) => t.x === x && t.y === y && !state.collected.includes(t.id));
  if (treasure) return `${direction} is allowed: it moves to (${x},${y}) and collects treasure ${treasure.id}.`;
  if (board.exit.x === x && board.exit.y === y) return `${direction} is allowed: it moves to (${x},${y}), the exit.`;
  return `${direction} is allowed: it moves to the open square (${x},${y}).`;
}