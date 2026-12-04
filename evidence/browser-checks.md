# P3 real-browser checks (not covered by the fixed suite)

| Check | Steps | Expected | Observed (date, browser) |
|---|---|---|---|
| Loading | `MODE=timeout`; click Hint | "Loading advice..." and Hint disabled; move buttons still work | |
| Unavailable server | Load page, stop the server (Ctrl+C), click Hint, then East | "Advice unavailable; keep playing."; East still moves | |
| Stale state | `MODE=timeout`; click Hint, then move or Reset before it returns | "State changed while waiting; request fresh advice."; old advice not shown | |
| Advice does not move | Note moves remaining; click Hint | Same moves remaining, position, score, collected | _to confirm on screen:_ moves remaining before / after Hint (`hint-c0b6212d`) |
| Your visible change | `MODE=success`: load the page, Hint, East, Hint | Start: `Allowed moves: east, south`, and with the hint `Why it is allowed: east is allowed: it moves to the open square (1,0).` After East: `Allowed moves: east, west`, old advice cleared, new hint explains east `collects treasure t1` | Hints `hint-c0b6212d` and `hint-a0175f59` returned east; _confirm on screen the two new lines_ |

Optional automation: an example Playwright 1.61.0 spec is provided to facilitators; it is not required.
