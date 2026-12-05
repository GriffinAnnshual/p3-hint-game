# P3 evidence record (keep it short)

Pair / personal branch: solo (no partner assigned; peer steps recorded as pending) · branch `p3/allowed-moves-hint` (base = supplied W3.10 starter `b5c96ea`, tagged `supplied-starter`; the branch was later merged into `main`, so where these records say `git diff main` the same comparison is now `git diff supplied-starter`)

| Milestone | Commit | Command(s) run | Actual result | Observed / unverified |
|---|---|---|---|---|
| Baseline (`make test CANDIDATE=project/game`) | `b5c96ea` (main) | `python lab.py test --candidate project/game`, then `python lab.py serve --candidate project/game --mode success` (no make on Windows) | 29/29 supplied adapter checks pass; game served on http://127.0.0.1:4310 | Observed, 1 Dec 2026 |
| Refactor: interface + normal/boundary tests | `580b078` | `npx tsc -p tsconfig.json`, `node --test tests/*.test.mjs` (in `project/game`) | 35/35 pass: 29 supplied + 6 mine in `tests/presentation.test.mjs` | Observed, 2 Dec 2026 |
| Hint integrated (state unchanged after advice) | `3b39efe` | `python lab.py serve --candidate project/game --mode success`; Hint at the start, East, Hint again | Hint `hint-c0b6212d` at the start and `hint-a0175f59` after East both suggested east (source: model). Terminal events: `{"requestId":"hint-c0b6212d",…,"outcome":"model-success","fallback":false}` and `{"requestId":"hint-a0175f59",…,"outcome":"model-success","fallback":false}`. Page now shows the allowed moves and a "Why it is allowed" line; changed supplied files `browser/index.html` (2 elements) and `browser/app.mjs` (import, render, showAdvice, move, onHint) | Observed, 2 Dec 2026 |
| Peer trace browser → adapter → validator → display | `23deba7` | Read the code path for one Hint click | **Self-trace** (no partner): `browser/app.mjs` `onHint()` → `browser/client.mjs` `askForHint()` POST `/api/hint` → `src/server.ts` creates `hint-…` ID → `src/handler.ts` `handleHint()` gets `allowedActions()` from the rules → `src/request-hint.ts` `requestHint()` (adapter, 2000 ms timeout) → `src/validation.ts` `validHint()` / `fallbackHint()` → `src/instrumentation.ts` `recordHint()` (terminal event) → back in `onHint()`: stale check on `stateVersion`, then `showAdvice()` with `explainHint()`. Advice only reaches `showAdvice()`; the only state change is `state = result.state` in `move()`. Unfinished at this checkpoint: browser failure modes, failure tests, evaluation, event diagnosis, review, release run | Observed (self-trace); **peer trace: pending** (no partner) |
| Rejection, fallback, UI failure states, stale discard | `23deba7` (no code change) | `node dist/server.js --mode validation\|timeout\|success --port 4310 --events-file run/events.jsonl` | Validation: illegal north replaced by fallback east (`hint-39a8ff77`, `validation-failure`). Timeout: loading + disabled Hint, fallback after ~2 s (`hint-ce3dd8a9`, `timeout`). Stale after move (`hint-4b771c96`) and after Reset (`hint-ade3f79c`): "State changed while waiting", old advice not shown. Server stopped: "Advice unavailable; keep playing.", East still moves. Details in `browser-checks.md` | Observed, 4 Dec 2026 |
| Own unit/integration checks (`node --test tests/*.test.mjs`) | `43f4d19` | `npx tsc -p tsconfig.json`, `node --test tests/*.test.mjs` | 41/41 pass: 29 supplied + 6 `presentation.test.mjs` + 6 `hint-flow.test.mjs` (permitted, valid-shaped illegal, timeout, no permitted action, unchanged state, every fallback explained as allowed). Evaluation: 5 cases in `evaluation-record.md`; legal (automatic) and helpful (my judgement) recorded separately; the irrelevant explanation is legal but not helpful | Observed, 4 Dec 2026 |
| Seeded failure diagnosed (request ID → event) | `43f4d19` | `--mode validation` and `--mode timeout` with `--events-file run/events.jsonl`; matched the page request ID to the event line | Both show the same fallback on the page; the event `outcome` tells them apart (`validation-failure` vs `timeout`), and the latency backs it up (2 ms vs 2004 ms). See "Failure linked to its event". Terminal events are local evidence, not Grafana | Observed, 4 Dec 2026 |
| PR / local review decision | `2fe42ca` (F1 fix), record in `57c7c8b` | `git diff --name-only main`, `git diff main -- browser/app.mjs`, then `npx tsc -p tsconfig.json` + `node --test tests/*.test.mjs` | Local review record (`review-record.md`): 4 findings; F1 (whitespace noise in `app.mjs`) fixed, F2–F4 accepted with reasons; 41/41 after the fix. Decision: self-review approve after F1 | Observed; **independent review and hosted PR: pending** (no partner) |
| Release candidate in local host (URL, restart command) | `57c7c8b` | From `p3-hint-game`: `python lab.py test --candidate project/game`, then `python lab.py serve --candidate project/game --mode success` and `--mode validation` | 29/29 supplied checks pass. URL http://127.0.0.1:4310. Success: allowed moves and the why line shown, moves unchanged after Hint. Validation: fallback hint shown, East still moves. **Restart:** Ctrl+C, then `python lab.py serve --candidate project/game --mode success` (it recompiles `dist/`); if 4310 is busy, add `--port 4311`. Local deployment evidence only; no BP or hosted deployment | Observed, 4 Dec 2026 |

## Bounded refactor

- Component and interface (signature, inputs, outputs, no mutation): new module `src/presentation.ts`.
  `describeAllowedMoves(board, state): { allowed: Direction[], text: string }` lists the moves allowed now;
  `explainHint(board, state, direction): string` says why a suggested direction is or isn't allowed (treasure,
  exit or open square). Both only read their inputs and return display data; legality comes from the supplied
  `allowedActions()` in `src/rules.ts`, so nothing here decides or applies a move.
- Exactly what changed from supplied code (files/functions): added `src/presentation.ts` and
  `tests/presentation.test.mjs`. No supplied file changed (`git diff --name-only main` lists only the new files).
  The host already serves `dist/presentation.js`, so no host change was needed. (At this milestone. The later page
  wiring changed two supplied files, `browser/index.html` and `browser/app.mjs`: see the "Hint integrated" row and
  `review-record.md`.)
- Tests (normal, boundary) and their independent expectations: expected values come from the reference board map
  (start (0,0), wall (1,1), treasure t1 (2,0), exit (2,2)), not from running the code.
  Normal: at the start only `east, south` (north/west are off the edge); at (1,0) `east, west` (south is the wall).
  Boundary: a won game has no allowed moves. Also: east from (1,0) collects t1; north at the start is not allowed;
  board and state are unchanged after both functions run.

## Purity and what each test protects against

`evaluate()` in `src/rules.ts` is supplied and unchanged: it copies the state (`copy()`) before changing anything and
returns a new object, so the caller's state is never mutated. My code never calls it to change state; the only state
change in the page is `state = result.state` in `move()`, on a player's move.

| Test (file) | Bug it would catch |
|---|---|
| the functions never change the board or the state (`presentation.test.mjs`) | Showing allowed moves or explaining a hint accidentally moves the player, spends a move or edits the board |
| at the start only east and south / at (1,0) east and west (`presentation.test.mjs`) | The page lists a move the rules would reject (off the edge, into the wall), or leaves out a legal one |
| a won game has no allowed moves (`presentation.test.mjs`) | The page invites moves after the game is over |
| explainHint east from (1,0) collects t1 / north at the start is not allowed (`presentation.test.mjs`) | The "why" line describes the wrong square, or calls an illegal move allowed |
| valid-shaped but illegal: west into the wall falls back to north (`hint-flow.test.mjs`) | A well-formed but illegal suggestion reaches the player instead of the safe fallback |
| timeout falls back to north, event says `timeout` (`hint-flow.test.mjs`) | A slow model blocks the game, or a timeout is logged as the wrong cause |
| lost game returns a null hint and never calls the client (`hint-flow.test.mjs`) | A move is invented for a finished game, or the model is asked when nothing is allowed |
| advice leaves the posted state unchanged (`hint-flow.test.mjs`) | Requesting a hint changes position, moves, score, collected or status |
| every fallback is explained as allowed (`hint-flow.test.mjs`) | The server's fallback and my explanation disagree, so the page calls the server's own safe move illegal |

## Evidence files

| File | What it shows |
|---|---|
| `test-supplied.log` | `python lab.py test --candidate project/game`: 29/29 supplied checks |
| `test-all.log` | `npx tsc -p tsconfig.json && node --test tests/*.test.mjs`: 41/41 (29 supplied + 12 mine) |
| `hint-events.jsonl` | The terminal hint events from the browser runs (validation, timeout, stale, success, won game), saved with `--events-file`. The Step 4 hints `hint-c0b6212d` / `hint-a0175f59` ran without the file, so they appear only as pasted terminal lines in the "Hint integrated" row |
| `browser-checks.md` | Real-browser observations |
| `evaluation-record.md` | Five advice cases: legal (automatic) and helpful (my judgement) recorded separately |
| `review-record.md` | Local review: changed files, design decision, findings, decision |
| `assistance-record.md` | Support used: what was assisted, and what I checked myself |
| `../screenshots/` | Screenshots (5 Dec 2026, Chromium via Playwright, compiled `dist/` of the final code): `01` allowed moves + why line (`hint-062858eb`, model-success), `02` validation fallback (`hint-bde34e1c`, validation-failure), `03` server stopped: "Advice unavailable" while the player still moved. The two events are the last lines of `hint-events.jsonl` |

## Support used

Parts of this project were drafted with a coding agent: `src/presentation.ts`, both of my test files, the exact
page edits, the F1 fix and the drafting of these notes. What was assisted, and what I checked and ran myself, is
recorded in `assistance-record.md` and in the "Assisted changes" row of `review-record.md`. The feature choice, the
browser checks, the helpful/not-helpful judgements and the failure diagnosis are mine.

## Failure linked to its event

| Mode | Browser request ID | Displayed result | Terminal event line | Cause |
|---|---|---|---|---|
| validation | `hint-39a8ff77` | `Suggested: east - A permitted next move. (source: fallback)` | `{"requestId":"hint-39a8ff77","latencyMs":2.09,"outcome":"validation-failure","fallback":true}` | The stub answered at once with north, which is off the board edge at (0,0); `validHint()` rejected it, so `fallbackHint()` gave the first allowed move, east |
| timeout | `hint-ce3dd8a9` | "Loading advice..." for about 2 s, then `Suggested: east - A permitted next move. (source: fallback)` | `{"requestId":"hint-ce3dd8a9","latencyMs":2004.23,"outcome":"timeout","fallback":true}` | The stub never answered; the 2000 ms deadline aborted it and the same fallback was used |

Unfinished criteria (honest list):

- Peer trace and partner review: pending, no partner was assigned (self-trace recorded instead).
- Independent reviewer decision and hosted PR: pending (local self-review only, `review-record.md`).
- Request ID for evaluation case 5 (irrelevant mode) not captured; observed on the page only.
- No automated test for the page; the page behaviour is covered by the manual `browser-checks.md`.
- Grafana view (W3.09) not used; terminal events are the local evidence.

## Handover

- Code: branch `p3/allowed-moves-hint` in `labs/w3-10/project/game` (base `main` = supplied starter).
- Run: from the lab root, `python lab.py serve --candidate project/game --mode success`, open http://127.0.0.1:4310; Ctrl+C stops it.
- Check: `python lab.py test --candidate project/game` (29 supplied), then in `project/game`: `npx tsc -p tsconfig.json` and `node --test tests/*.test.mjs` (41).
- Failure modes: `--mode validation | timeout | malformed | provider-failure | irrelevant`.
- Unfinished items: the list above.
