# P3 evidence record (keep it short)

Pair / personal branch: solo (no partner assigned; peer steps recorded as pending) · branch `p3/allowed-moves-hint` (base `main` = supplied W3.10 starter)

| Milestone | Commit | Command(s) run | Actual result | Observed / unverified |
|---|---|---|---|---|
| Baseline (`make test CANDIDATE=project/game`) | `b5c96ea` (main) | `python lab.py test --candidate project/game`, then `python lab.py serve --candidate project/game --mode success` (no make on Windows) | 29/29 supplied adapter checks pass; game served on http://127.0.0.1:4310 | Observed, 1 Dec 2026 |
| Refactor: interface + normal/boundary tests | `580b078` | `npx tsc -p tsconfig.json`, `node --test tests/*.test.mjs` (in `project/game`) | 35/35 pass: 29 supplied + 6 mine in `tests/presentation.test.mjs` | Observed, 2 Dec 2026 |
| Hint integrated (state unchanged after advice) | `3b39efe` | `python lab.py serve --candidate project/game --mode success`; Hint at the start, East, Hint again | Hint `hint-c0b6212d` at the start and `hint-a0175f59` after East both suggested east (source: model). Terminal events: `{"requestId":"hint-c0b6212d",…,"outcome":"model-success","fallback":false}` and `{"requestId":"hint-a0175f59",…,"outcome":"model-success","fallback":false}`. Page now shows the allowed moves and a "Why it is allowed" line; changed supplied files `browser/index.html` (2 elements) and `browser/app.mjs` (import, render, showAdvice, move, onHint) | Observed, 2 Dec 2026 |
| Peer trace browser → adapter → validator → display | `23deba7` | Read the code path for one Hint click | **Self-trace** (no partner): `browser/app.mjs` `onHint()` → `browser/client.mjs` `askForHint()` POST `/api/hint` → `src/server.ts` creates `hint-…` ID → `src/handler.ts` `handleHint()` gets `allowedActions()` from the rules → `src/request-hint.ts` `requestHint()` (adapter, 2000 ms timeout) → `src/validation.ts` `validHint()` / `fallbackHint()` → `src/instrumentation.ts` `recordHint()` (terminal event) → back in `onHint()`: stale check on `stateVersion`, then `showAdvice()` with `explainHint()`. Advice only reaches `showAdvice()`; the only state change is `state = result.state` in `move()`. Unfinished at this checkpoint: browser failure modes, failure tests, evaluation, event diagnosis, review, release run | Observed (self-trace); **peer trace: pending** (no partner) |
| Rejection, fallback, UI failure states, stale discard | `23deba7` (no code change) | `node dist/server.js --mode validation\|timeout\|success --port 4310 --events-file run/events.jsonl` | Validation: illegal north replaced by fallback east (`hint-39a8ff77`, `validation-failure`). Timeout: loading + disabled Hint, fallback after ~2 s (`hint-ce3dd8a9`, `timeout`). Stale after move (`hint-4b771c96`) and after Reset (`hint-ade3f79c`): "State changed while waiting", old advice not shown. Server stopped: "Advice unavailable; keep playing.", East still moves. Details in `browser-checks.md` | Observed, 4 Dec 2026 |
| Own unit/integration checks (`node --test tests/*.test.mjs`) | `43f4d19` | `npx tsc -p tsconfig.json`, `node --test tests/*.test.mjs` | 41/41 pass: 29 supplied + 6 `presentation.test.mjs` + 6 `hint-flow.test.mjs` (permitted, valid-shaped illegal, timeout, no permitted action, unchanged state, every fallback explained as allowed). Evaluation: 5 cases in `evaluation-record.md`; legal (automatic) and helpful (my judgement) recorded separately; the irrelevant explanation is legal but not helpful | Observed, 4 Dec 2026 |
| Seeded failure diagnosed (request ID → event) | `43f4d19` | `--mode validation` and `--mode timeout` with `--events-file run/events.jsonl`; matched the page request ID to the event line | Both show the same fallback on the page; the event `outcome` tells them apart (`validation-failure` vs `timeout`), and the latency backs it up (2 ms vs 2004 ms). See "Failure linked to its event". Terminal events are local evidence, not Grafana | Observed, 4 Dec 2026 |
| PR / local review decision | | | | |
| Release candidate in local host (URL, restart command) | | | | |

## Bounded refactor

- Component and interface (signature, inputs, outputs, no mutation): new module `src/presentation.ts`.
  `describeAllowedMoves(board, state): { allowed: Direction[], text: string }` lists the moves allowed now;
  `explainHint(board, state, direction): string` says why a suggested direction is or isn't allowed (treasure,
  exit or open square). Both only read their inputs and return display data; legality comes from the supplied
  `allowedActions()` in `src/rules.ts`, so nothing here decides or applies a move.
- Exactly what changed from supplied code (files/functions): added `src/presentation.ts` and
  `tests/presentation.test.mjs`. No supplied file changed (`git diff --name-only main` lists only the new files).
  The host already serves `dist/presentation.js`, so no host change was needed.
- Tests (normal, boundary) and their independent expectations: expected values come from the reference board map
  (start (0,0), wall (1,1), treasure t1 (2,0), exit (2,2)), not from running the code.
  Normal: at the start only `east, south` (north/west are off the edge); at (1,0) `east, west` (south is the wall).
  Boundary: a won game has no allowed moves. Also: east from (1,0) collects t1; north at the start is not allowed;
  board and state are unchanged after both functions run.

## Failure linked to its event

| Mode | Browser request ID | Displayed result | Terminal event line | Cause |
|---|---|---|---|---|
| validation | `hint-39a8ff77` | `Suggested: east - A permitted next move. (source: fallback)` | `{"requestId":"hint-39a8ff77","latencyMs":2.09,"outcome":"validation-failure","fallback":true}` | The stub answered at once with north, which is off the board edge at (0,0); `validHint()` rejected it, so `fallbackHint()` gave the first allowed move, east |
| timeout | `hint-ce3dd8a9` | "Loading advice..." for about 2 s, then `Suggested: east - A permitted next move. (source: fallback)` | `{"requestId":"hint-ce3dd8a9","latencyMs":2004.23,"outcome":"timeout","fallback":true}` | The stub never answered; the 2000 ms deadline aborted it and the same fallback was used |

Unfinished criteria (honest list):

- Peer trace and partner review: pending, no partner was assigned (self-trace recorded instead).
