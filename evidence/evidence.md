# P3 evidence record (keep it short)

Pair / personal branch: pair to be confirmed · branch `p3/allowed-moves-hint` (base `main` = supplied W3.10 starter)

| Milestone | Commit | Command(s) run | Actual result | Observed / unverified |
|---|---|---|---|---|
| Baseline (`make test CANDIDATE=project/game`) | `b5c96ea` (main) | `python lab.py test --candidate project/game`, then `python lab.py serve --candidate project/game --mode success` (no make on Windows) | 29/29 supplied adapter checks pass; game served on http://127.0.0.1:4310 | Observed, 1 Dec 2026 |
| Refactor: interface + normal/boundary tests | `580b078` | `npx tsc -p tsconfig.json`, `node --test tests/*.test.mjs` (in `project/game`) | 35/35 pass: 29 supplied + 6 mine in `tests/presentation.test.mjs` | Observed, 2 Dec 2026 |
| Hint integrated (state unchanged after advice) | `3b39efe` | `python lab.py serve --candidate project/game --mode success`; Hint at the start, East, Hint again | Hint `hint-c0b6212d` at the start and `hint-a0175f59` after East both suggested east (source: model). Terminal events: `{"requestId":"hint-c0b6212d",…,"outcome":"model-success","fallback":false}` and `{"requestId":"hint-a0175f59",…,"outcome":"model-success","fallback":false}`. Page now shows the allowed moves and a "Why it is allowed" line; changed supplied files `browser/index.html` (2 elements) and `browser/app.mjs` (import, render, showAdvice, move, onHint) | Observed, 2 Dec 2026 |
| Peer trace browser → adapter → validator → display | | | | |
| Rejection, fallback, UI failure states, stale discard | | | | |
| Own unit/integration checks (`node --test tests/*.test.mjs`) | | | | |
| Seeded failure diagnosed (request ID → event) | | | | |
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
| validation | | | | |
| timeout | | | | |

Unfinished criteria (honest list):
