// My tests for src/presentation.ts. Expected values come from the reference board itself:
//   P . T     start (0,0), treasure t1 at (2,0)
//   . # .     wall at (1,1)
//   . . E     exit at (2,2)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { describeAllowedMoves, explainHint } from '../dist/presentation.js';
import { initialState, REFERENCE_BOARD } from '../dist/rules.js';

const at = (x, y, movesRemaining, extra = {}) => ({
  position: { x, y }, movesRemaining, score: 0, collected: [], status: 'playing', ...extra,
});

test('normal: at the start only east and south are allowed (north and west are off the edge)', () => {
  const view = describeAllowedMoves(REFERENCE_BOARD, initialState());
  assert.deepEqual(view.allowed, ['east', 'south']);
  assert.equal(view.text, 'Allowed moves: east, south');
});

test('normal: at (1,0) south is blocked by the wall, so east and west remain', () => {
  assert.deepEqual(describeAllowedMoves(REFERENCE_BOARD, at(1, 0, 5)).allowed, ['east', 'west']);
});

test('boundary: a won game has no allowed moves', () => {
  const view = describeAllowedMoves(REFERENCE_BOARD, at(2, 2, 2, { score: 10, collected: ['t1'], status: 'won' }));
  assert.deepEqual(view.allowed, []);
  assert.equal(view.text, 'No allowed moves: the game is won.');
});

test('explainHint: east from (1,0) is allowed and collects the treasure', () => {
  assert.equal(explainHint(REFERENCE_BOARD, at(1, 0, 5), 'east'),
    'east is allowed: it moves to (2,0) and collects treasure t1.');
});

test('explainHint: north at the start is not allowed', () => {
  assert.equal(explainHint(REFERENCE_BOARD, initialState(), 'north'),
    'north is not allowed here (allowed: east, south).');
});

test('the functions never change the board or the state', () => {
  const state = at(2, 1, 3, { score: 10, collected: ['t1'] });
  const stateBefore = structuredClone(state);
  const boardBefore = structuredClone(REFERENCE_BOARD);
  describeAllowedMoves(REFERENCE_BOARD, state);
  explainHint(REFERENCE_BOARD, state, 'south');
  assert.deepEqual(state, stateBefore);
  assert.deepEqual(REFERENCE_BOARD, boardBefore);
});