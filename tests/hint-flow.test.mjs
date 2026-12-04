// My integration checks: the real handler + validator + fallback, with controlled clients, on states
// from my own play-through of the reference board. Expected values come from the board map:
//   P . T     start (0,0), treasure t1 at (2,0)
//   . # .     wall at (1,1)
//   . . E     exit at (2,2)
// Fallback = first allowed move in north, east, south, west order.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handleHint } from '../dist/handler.js';
import { REFERENCE_BOARD } from '../dist/rules.js';
import { failingClient, fixedClient, hangingClient } from '../dist/clients.js';
import { explainHint } from '../dist/presentation.js';

const at = (x, y, movesRemaining, extra = {}) => ({
  position: { x, y }, movesRemaining, score: 0, collected: [], status: 'playing', ...extra,
});
const NEAR_GOAL = at(2, 1, 3, { score: 10, collected: ['t1'] }); // allowed: north, south
const move = (direction, explanation) => ({ action: { type: 'move', direction }, explanation });

async function ask(id, state, client, timeoutMs = 2000) {
  const body = { boardId: 'reference', state, stateVersion: 0 };
  const before = structuredClone(body);
  const events = [];
  const envelope = await handleHint(body, { requestId: id, client, timeoutMs, emit: (e) => events.push(e) });
  return { envelope, events, body, before };
}

test('permitted: near the goal, south to the exit is accepted from the model', async () => {
  const { envelope, events } = await ask('p3-permitted', NEAR_GOAL, fixedClient(move('south', 'The exit is one step south.')));
  assert.equal(envelope.source, 'model');
  assert.deepEqual(envelope.hint, move('south', 'The exit is one step south.'));
  assert.equal(events[0].outcome, 'model-success');
  assert.equal(explainHint(REFERENCE_BOARD, NEAR_GOAL, 'south'), 'south is allowed: it moves to (2,2), the exit.');
});

test('valid-shaped but illegal: west into the wall from (2,1) falls back to north', async () => {
  const { envelope, events } = await ask('p3-illegal', NEAR_GOAL, fixedClient(move('west', 'Go west.')));
  assert.equal(envelope.source, 'fallback');
  assert.deepEqual(envelope.hint, move('north', 'A permitted next move.'));
  assert.deepEqual(events, [{ requestId: 'p3-illegal', latencyMs: events[0].latencyMs, outcome: 'validation-failure', fallback: true }]);
});

test('timeout: a hanging client at (0,1) falls back to north, and the event says timeout', async () => {
  const { envelope, events } = await ask('p3-timeout', at(0, 1, 5), hangingClient(), 50);
  assert.equal(envelope.source, 'fallback');
  assert.deepEqual(envelope.hint, move('north', 'A permitted next move.'));
  assert.equal(events[0].outcome, 'timeout');
  assert.equal(events[0].fallback, true);
});

test('no permitted action: a lost game returns a null hint and never calls the client', async () => {
  const client = fixedClient(move('north', 'Unused.'));
  const { envelope, events } = await ask('p3-lost', at(0, 2, 0, { status: 'lost' }), client);
  assert.equal(envelope.hint, null);
  assert.equal(envelope.source, 'fallback');
  assert.equal(client.calls.length, 0);
  assert.equal(events[0].outcome, 'no-action');
});

test('advice leaves the posted state unchanged (position, moves, score, collected, status)', async () => {
  const { body, before } = await ask('p3-unchanged', NEAR_GOAL, fixedClient(move('north', 'Step back north.')));
  assert.deepEqual(body, before);
});

test('every fallback the server picks is explained as allowed by my presentation function', async () => {
  for (const state of [at(0, 0, 6), at(1, 0, 5), NEAR_GOAL, at(0, 1, 5)]) {
    const { envelope } = await ask('p3-explain', state, failingClient());
    const direction = envelope.hint.action.direction;
    assert.match(explainHint(REFERENCE_BOARD, state, direction), new RegExp(`^${direction} is allowed`));
  }
});