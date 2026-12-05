# P3 real-browser checks (not covered by the fixed suite)

Build tested: the browser checks ran on the compiled `dist/` of commit `23deba7` (`node dist/server.js`). The
only later code change is the whitespace-only review fix F1 (`2fe42ca`), so the behaviour is the same. The final
release run used `python lab.py serve --candidate project/game`, which recompiles from source before serving.

| Check | Steps | Expected | Observed (date, browser) |
|---|---|---|---|
| Loading | `MODE=timeout`; click Hint | "Loading advice..." and Hint disabled; move buttons still work | ✔ 4 Dec 2026, Edge. `--mode timeout`: "Loading advice..." with Hint disabled for about 2 s, then `Suggested: east - A permitted next move.` (source: fallback, `hint-ce3dd8a9`); event `outcome":"timeout","fallback":true`, latency 2004 ms. Move buttons still worked while loading |
| Unavailable server | Load page, stop the server (Ctrl+C), click Hint, then East | "Advice unavailable; keep playing."; East still moves | ✔ 4 Dec 2026, Edge. Page loaded with `--mode success`, then the server was stopped (Ctrl+C; `netstat` showed nothing on 4310). Hint showed "Advice unavailable; keep playing."; East still moved the player and moves remaining went down by one. No event was logged, because the request never reached a server. (A first attempt reached a still-running server, `hint-a80f4e1f`, model-success: Ctrl+C had gone to the wrong window.) |
| Stale state | `MODE=timeout`; click Hint, then move or Reset before it returns | "State changed while waiting; request fresh advice."; old advice not shown | ✔ 4 Dec 2026, Edge. Hint then East at once: player moved immediately; after about 2 s "State changed while waiting; request fresh advice." (`hint-4b771c96`, timeout event 2009 ms). Hint then Reset: same message (`hint-ade3f79c`, timeout event 2011 ms). Old advice not shown either time |
| Advice does not move | Note moves remaining; click Hint | Same moves remaining, position, score, collected | ✔ 4 Dec 2026, Edge. `--mode validation`: moves remaining stayed 6, position (0,0), score 0, collected [] after Hint (`hint-39a8ff77`) |
| Your visible change | `MODE=success`: load the page, Hint, East, Hint | Start: `Allowed moves: east, south`, and with the hint `Why it is allowed: east is allowed: it moves to the open square (1,0).` After East: `Allowed moves: east, west`, old advice cleared, new hint explains east `collects treasure t1` | ✔ 4 Dec 2026, Edge. `Allowed moves: east, south` at the start; with the fallback hint (`hint-39a8ff77`, validation mode) `Why it is allowed: east is allowed: it moves to the open square (1,0).`; first seen in success mode with `hint-c0b6212d` / `hint-a0175f59` |

Optional automation: an example Playwright 1.61.0 spec is provided to facilitators; it is not required.
