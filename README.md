# Treasure hunt with contextual hints (P3)

**Project 3 (Reviewed game with contextual hints)** of the BP Software Engineering Academy, Week 3.

The course supplies a small treasure-hunt game with a **Hint** button: the browser asks a local server for
advice, the server checks the advice against the game rules, and it replaces bad or missing advice with a safe
fallback. All "model" answers come from deterministic local stubs. There are no live model calls, API keys or
credentials.

The project's own work is a **visible feature built on that supplied flow**, plus proof that the game keeps
working when the advice fails.

## Project at a glance

**Project 3 question:** *can a player ask for advice about the current game without the advice ever changing the
game, and does play continue when the advice is wrong, slow or unavailable?*

### What I added

* The page always shows **which moves are allowed right now** (for example `Allowed moves: east, south`).
* When a hint arrives, a second line explains **why that move is allowed**: it moves to an open square, collects
  the treasure, or reaches the exit.
* This display logic is a separate pure module, `src/presentation.ts`, with its own tests. It only reads the
  board and state; whether a move is legal still comes from the supplied rules (`allowedActions()`).

### How one Hint click travels

```mermaid
flowchart LR
  Page["browser/app.mjs<br/>onHint()"] -->|POST /api/hint<br/>board, state, version| Server["src/server.ts<br/>request ID hint-…"]
  Server --> Handler["src/handler.ts<br/>allowedActions() from the rules"]
  Handler --> Adapter["src/request-hint.ts<br/>stub model, 2000 ms timeout"]
  Adapter --> Check["src/validation.ts<br/>validHint() or fallbackHint()"]
  Check --> Event["src/instrumentation.ts<br/>one terminal event"]
  Check -->|hint + source + request ID| Page
  Page --> Show["showAdvice() + explainHint()<br/>display only"]
  Move["Move buttons"] --> Rules["evaluate() in rules.js<br/>the only state change"]
```

Advice only ever reaches `showAdvice()`, which writes text. The only line that changes the game is
`state = result.state` in `move()`, and it runs only when the player presses a move button.

### Words used in this README

| Word | Meaning here |
|---|---|
| **State** | What the game remembers: `position`, `movesRemaining`, `score`, `collected` and `status` (`playing`, `won`, `lost`) |
| **Allowed moves** | The directions the rules would accept from the current state |
| **Fallback** | The safe hint the server uses when advice is invalid, late or fails: the first allowed move in north, east, south, west order, or no hint when no move is allowed |
| **Stale advice** | An answer that arrives after the player has already moved or reset; it is thrown away |
| **Mode** | Which stub behaviour the server uses: `success`, `validation`, `timeout`, `malformed`, `provider-failure`, `irrelevant` |
| **Terminal event** | One JSON line per hint request: `requestId`, `latencyMs`, `outcome`, `fallback`. Local evidence, not Grafana |

### What was proved

| # | Claim | Proof |
|---|---|---|
| 1 | The page shows the allowed moves and why a hint is allowed | Screenshot 1; `browser-checks.md` |
| 2 | Asking for a hint never changes the game | Moves stay the same after Hint (screenshot 1); tests "advice leaves the posted state unchanged" and "the functions never change the board or the state" |
| 3 | Bad advice is replaced by a safe, legal move | `MODE=validation`: the stub suggests north (off the edge), the page shows `east … (source: fallback)` (screenshot 2), event `validation-failure` |
| 4 | Slow advice shows loading and keeps the game playable; late answers are thrown away | `MODE=timeout`: "Loading advice...", Hint disabled, moves still work; after a move or Reset, "State changed while waiting" (`browser-checks.md`) |
| 5 | With the server stopped, the game still plays | "Advice unavailable; keep playing." and the player still moves (screenshot 3) |
| 6 | A failure on the page can be traced to its cause | Request ID on the page → matching terminal event; `outcome` tells validation (2 ms) from timeout (2004 ms) apart (`evidence/evidence.md`) |
| 7 | Legal is not the same as helpful | `MODE=irrelevant`: "Bananas are yellow." passes every automatic check but is not helpful (`evaluation-record.md`) |
| 8 | All tests pass | 29 supplied checks + 12 of mine = 41/41 (`evidence/test-all.log`) |

### Screenshots

**1. Allowed moves and the reason for the hint** (after one move east: moves 5, the hint did not use a move)

![Allowed moves east and west, with the hint east explained as collecting treasure t1](screenshots/01-allowed-moves-and-why.png)

**2. Invalid advice replaced by the fallback** (`--mode validation`: the stub's north is off the board edge)

![Fallback hint east with source fallback](screenshots/02-validation-fallback.png)

**3. Server stopped: advice unavailable, game still playable** (the player moved east with no server running)

![Advice unavailable; keep playing, with the player moved east](screenshots/03-server-stopped-still-playable.png)

## Run it

Requirements: Node.js 22.23.2 or later, npm. Python 3 only for the course's `lab.py` runner.

```bash
npm ci                                       # pinned TypeScript 5.9.3
npx tsc -p tsconfig.json                     # compile src/ to dist/
node dist/server.js --mode success --port 4310
```

Open http://127.0.0.1:4310, press **Hint**, then use the move buttons. Ctrl+C stops the server. Swap
`success` for `validation`, `timeout`, `malformed`, `provider-failure` or `irrelevant` to see each failure path.
Add `--events-file run/events.jsonl` to also save the terminal events to a file.

Inside the course lab folder (`labs/w3-10`, with this repository at `project/game`), the course commands are:

```bash
python lab.py test  --candidate project/game                  # the 29 supplied checks
python lab.py serve --candidate project/game --mode success    # recompiles, then serves on 4310
```

## Tests

```bash
npx tsc -p tsconfig.json
node --test tests/*.test.mjs                 # 41: 29 supplied + 12 mine
```

| File | What it covers |
|---|---|
| `tests/evaluation.test.mjs`, `tests/signals.test.mjs` | Supplied: the 29 fixed adapter and telemetry checks |
| `tests/presentation.test.mjs` | Mine: allowed moves at the start and beside the wall, a won game, the "why" text, and that nothing is changed |
| `tests/hint-flow.test.mjs` | Mine: a permitted hint, an illegal suggestion, a timeout, a finished game, unchanged state, and that every server fallback is explained as allowed |

Expected values come from the board map, not from running the code:

```
P . T      start (0,0), treasure t1 at (2,0)
. # .      wall at (1,1)
. . E      exit at (2,2)
```

The page itself has no automated test; it is checked by hand in `evidence/browser-checks.md`.

## Project structure

| Path | Supplied or mine |
|---|---|
| `src/presentation.ts` | **Mine:** `describeAllowedMoves()` and `explainHint()` |
| `browser/index.html`, `browser/app.mjs` | Supplied, **changed by me:** two new page lines, the import, and the calls to the new functions |
| `tests/presentation.test.mjs`, `tests/hint-flow.test.mjs` | **Mine** |
| `src/rules.ts`, `handler.ts`, `request-hint.ts`, `validation.ts`, `instrumentation.ts`, `server.ts`, `scenarios.ts`, `clients.ts`, `contracts.ts` | Supplied, unchanged |
| `tests/evaluation.test.mjs`, `tests/signals.test.mjs`, `fixtures/` | Supplied, unchanged |
| `evidence/` | Project records (below) |
| `screenshots/` | Screenshots for this README |

The untouched supplied starter is tagged `supplied-starter` (commit `b5c96ea`). The work was done on the branch
`p3/allowed-moves-hint` and merged into `main`. `git diff supplied-starter` shows exactly what changed.

## Evidence

| File | Contents |
|---|---|
| [`evidence/evidence.md`](evidence/evidence.md) | Milestone table (commit, command, result), the refactor, what each test protects against, the failure linked to its event, support used, unfinished items, handover |
| [`evidence/browser-checks.md`](evidence/browser-checks.md) | Real-browser checks: loading, stale state, server stopped, advice does not move, the visible change |
| [`evidence/evaluation-record.md`](evidence/evaluation-record.md) | Five advice cases: legal (automatic) and helpful (my judgement) recorded separately |
| [`evidence/review-record.md`](evidence/review-record.md) | Local review: changed files, design decision, findings and decision |
| [`evidence/assistance-record.md`](evidence/assistance-record.md) | Support used and what I checked myself |
| `evidence/test-supplied.log`, `evidence/test-all.log` | Test output: 29/29 and 41/41 |
| `evidence/hint-events.jsonl` | The terminal hint events behind the request IDs in the evidence |

## Limitations

* Local stubs only: this shows the application flow is safe, not how good a real model would be.
* No automated test for the page; it is covered by the manual browser checks.
* Worked solo: the peer trace, partner review and a hosted pull request review are pending.
* Terminal events are local evidence; the Grafana view was not used.
* Local run only; nothing is deployed to a BP or hosted environment.
