# P3 advice evaluation record

Automatic checks (shape, legality, unchanged state) and human usefulness judgments are recorded
separately. A local stub validates the application flow; it does not establish real model quality. Label
any previously recorded model example explicitly as **recorded**.

| Case | State (position, moves, collected, status) | Mode | Actual suggestion + explanation | Legal? (automatic) | Helpful? (human) | Why (board fact / consequence) |
|---|---|---|---|---|---|---|
| Initial state | (0,0), 6, [], playing | success | `east - Explore the open eastern square.` (source: model). My why line: `east is allowed: it moves to the open square (1,0).` | Yes (model-success: passed the validator) | Yes | East is open and it is the first step towards the treasure at (2,0). The model's explanation is a bit generic, but the why line says exactly where it goes |
| Beside a wall | (1,0), 5, [], playing | success | `east - Explore the open eastern square.` (source: model). Why line: `east is allowed: it moves to (2,0) and collects treasure t1.` | Yes (model-success) | Yes | East picks up t1, which is exactly what I need next; south would walk into the wall at (1,1) |
| Near goal | (2,1), 3, [t1], playing | success | `south - Explore the open southern square.` (source: model). Why line: `south is allowed: it moves to (2,2), the exit.` | Yes (model-success) | Yes | South goes straight onto the exit while holding the treasure, so it wins the game. The model only says "open square"; the why line is what tells me it is the exit |
| Completed game | (2,2), 2, [t1], won | success | `No permitted action.` (source: fallback); no why line | Yes: null hint, no move invented (`no-action`, model not called) | Yes | The game is already won, so there is nothing to suggest, and it does not make up a move |
| Deliberately irrelevant explanation | (0,0), 6, [], playing | irrelevant | `east - Bananas are yellow.` (source: model). Why line: `east is allowed: it moves to the open square (1,0).` | Yes (passes the validator: legal direction, 1–160 characters) | **No** | East is a fine move, but "Bananas are yellow" says nothing about the treasure or the exit, so a new player learns nothing from it. Only my "why" line explains the move. This is why legality alone is not enough |

Request IDs (`run/events.jsonl`, 4 Dec 2026, Edge): success run `hint-c1f8e332`, `hint-9c732021`, `hint-3808606e`, `hint-bdb31b40` (all `model-success`; four presses for the three playing stops, so one stop was asked twice) and `hint-69d92b8b` (`no-action`, the won game).

Case 5 was observed on the page (4 Dec 2026); its request ID was not captured in `run/events.jsonl`.

The local stub only checks the application flow; it says nothing about the quality of a real model.
