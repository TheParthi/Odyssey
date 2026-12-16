import type { LldChange } from '../../../change.js';
import { CONTRACTS_B5 } from '../contracts-b5.js';

const contract = (id: string) => CONTRACTS_B5[id];

/** ops after the change: the original ones with `extra` appended to their description, plus new ones. */
const ops = (id: string, extra: Readonly<Record<string, string>>, added: LldChange['ops'] = []): LldChange['ops'] => [
  ...(contract(id)?.ops ?? []).map((o) => (extra[o.op] === undefined ? o : { ...o, does: `${o.does} After the change: ${extra[o.op] ?? ''}` })),
  ...added,
];

/** Runnable requirement changes for the problems of batch-05 (see change.ts). */
export const CHANGES_B5: Readonly<Record<string, LldChange>> = {
  'lld-35': {
    id: 'lld-35',
    index: 0,
    change: "Downvoting an answer costs the voter 1 point.",
    ops: ops('lld-35', { "vote": "The voter also pays: a downvote on an answer costs the voter 1 reputation (refunded when the vote is removed or changed); downvoting a question costs nothing." }),
    refusal: `${contract('lld-35')?.refusal ?? ''}`,
    cases: [
      { name: 'downvoting an answer costs the voter, removing refunds', kind: 'example', input: [{"op": "user", "id": "ana"}, {"op": "user", "id": "bo"}, {"op": "user", "id": "cy"}, {"op": "ask", "id": "Q1", "user": "ana", "title": "Why?", "tags": ["x"]}, {"op": "answer", "id": "A1", "question": "Q1", "user": "bo"}, {"op": "answer", "id": "A2", "question": "Q1", "user": "cy"}, {"op": "vote", "user": "ana", "post": "A1", "dir": 1}, {"op": "vote", "user": "cy", "post": "A1", "dir": 1}, {"op": "vote", "user": "bo", "post": "A2", "dir": -1}, {"op": "rep", "user": "bo"}, {"op": "vote", "user": "bo", "post": "A2", "dir": 0}, {"op": "rep", "user": "bo"}], expected: ["ana joined (1 rep)", "bo joined (1 rep)", "cy joined (1 rep)", "Q1 by ana: Why? [x]", "A1 on Q1 by bo", "A2 on Q1 by cy", "ana upvoted A1 (score 1); bo rep 11", "cy upvoted A1 (score 2); bo rep 21", "bo downvoted A2 (score -1); cy rep 1", "bo: 20", "bo removed vote on A2 (score 0); cy rep 3", "bo: 21"], why: 'bo pays 1 for the answer downvote (21 → 20) and gets it back when the vote is removed.' },
      { name: 'downvoting a question costs the voter nothing', kind: 'edge', input: [{"op": "user", "id": "ana"}, {"op": "user", "id": "bo"}, {"op": "user", "id": "cy"}, {"op": "ask", "id": "Q1", "user": "ana", "title": "Why?", "tags": ["x"]}, {"op": "answer", "id": "A1", "question": "Q1", "user": "bo"}, {"op": "vote", "user": "ana", "post": "A1", "dir": 1}, {"op": "vote", "user": "cy", "post": "A1", "dir": 1}, {"op": "vote", "user": "bo", "post": "Q1", "dir": -1}, {"op": "rep", "user": "bo"}, {"op": "vote", "user": "bo", "post": "Q1", "dir": 1}, {"op": "rep", "user": "bo"}], expected: ["ana joined (1 rep)", "bo joined (1 rep)", "cy joined (1 rep)", "Q1 by ana: Why? [x]", "A1 on Q1 by bo", "ana upvoted A1 (score 1); bo rep 11", "cy upvoted A1 (score 2); bo rep 21", "bo downvoted Q1 (score -1); ana rep 1", "bo: 21", "bo upvoted Q1 (score 1); ana rep 8", "bo: 21"], why: 'The cost applies to answers only; bo stays at 21.' },
    ],
    invalid: [],
  },
  'lld-36': {
    id: 'lld-36',
    index: 0,
    change: "Add a pedestrian phase after every cycle.",
    ops: ops('lld-36', { "setup": "Optional walk: number (whole seconds, >= 0). With walk > 0 the all-red after the last phase is followed by \"pedestrians walk\" for walk seconds, then the first phase green; the cycle line adds \", walk <w>\" and the total includes it." }),
    refusal: `${contract('lld-36')?.refusal ?? ''} After the change also: a negative walk ("Walk must be").`,
    cases: [
      { name: "the walk phase closes every cycle", kind: 'example', input: [{"op": "setup", "phases": [{"name": "NS", "green": 10, "yellow": 3}, {"name": "EW", "green": 8, "yellow": 2}], "allRed": 2, "walk": 5}, {"op": "tick", "seconds": 25}, {"op": "tick", "seconds": 4}, {"op": "status"}, {"op": "tick", "seconds": 6}, {"op": "status"}], expected: ["cycle: NS 10+3, EW 8+2, all-red 2, walk 5 (32 s)", "t=10 NS yellow; t=13 all red; t=15 EW green; t=23 EW yellow; t=25 all red", "t=27 pedestrians walk", "t=29: pedestrians walk (3 s left)", "t=32 NS green", "t=35: NS green (7 s left)"], why: "After the last phase's all-red, pedestrians cross, then the cycle restarts." },
      { name: "an emergency during the walk waits for it to end", kind: 'edge', input: [{"op": "setup", "phases": [{"name": "NS", "green": 10, "yellow": 3}, {"name": "EW", "green": 8, "yellow": 2}], "allRed": 2, "walk": 5}, {"op": "tick", "seconds": 27}, {"op": "emergency", "phase": "EW"}, {"op": "tick", "seconds": 5}], expected: ["cycle: NS 10+3, EW 8+2, all-red 2, walk 5 (32 s)", "t=10 NS yellow; t=13 all red; t=15 EW green; t=23 EW yellow; t=25 all red; t=27 pedestrians walk", "emergency for EW: EW green after pedestrians walk", "t=32 EW green (held)"], why: "The walk state is a normal state: the emergency green follows it." },
    ],
    invalid: [{ name: 'negative walk', input: [{ op: 'setup', phases: [{ name: 'NS', green: 5, yellow: 2 }, { name: 'EW', green: 5, yellow: 2 }], allRed: 1, walk: -1 }], error: 'Walk must be', why: 'A walk phase cannot last a negative time.' }],
  },
  'lld-37': {
    id: 'lld-37',
    index: 1,
    change: "Oat milk instead of milk.",
    ops: ops('lld-37', { "order": "Add-on oat-milk (+25): replaces all the milk the drink needs (including earlier add-ons) with the same units of oat; label \"oat milk\"." }),
    refusal: `${contract('lld-37')?.refusal ?? ''}`,
    cases: [
      { name: "oat milk replaces milk", kind: 'example', input: [{"op": "refill", "ingredient": "coffee", "units": 5}, {"op": "refill", "ingredient": "water", "units": 5}, {"op": "refill", "ingredient": "milk", "units": 5}, {"op": "refill", "ingredient": "oat", "units": 4}, {"op": "order", "drink": "latte", "addons": ["oat-milk"], "paid": 200}, {"op": "stock"}, {"op": "order", "drink": "cappuccino", "addons": ["extra-milk", "oat-milk"], "paid": 200}, {"op": "stock"}], expected: ["coffee: 5", "water: 5", "milk: 5", "oat: 4", "latte + oat milk: 175, paid 200, change 25", "coffee 4, milk 5, oat 2, water 4", "cappuccino + extra milk + oat milk: 185, paid 200, change 15 | low: oat 0 left", "coffee 3, milk 5, oat 0, water 3"], why: "The latte takes 2 oat and no milk; extra milk added before the swap becomes oat too." },
      { name: "not enough oat refuses the whole drink", kind: 'failure', input: [{"op": "refill", "ingredient": "coffee", "units": 5}, {"op": "refill", "ingredient": "water", "units": 5}, {"op": "refill", "ingredient": "milk", "units": 5}, {"op": "refill", "ingredient": "oat", "units": 1}, {"op": "order", "drink": "latte", "addons": ["oat-milk"], "paid": 200}, {"op": "order", "drink": "latte", "addons": ["oat-milk"], "paid": 150}, {"op": "stock"}], expected: ["coffee: 5", "water: 5", "milk: 5", "oat: 1", "refused: not enough oat for latte (needs 2, has 1); 200 returned", "refused: latte + oat milk costs 175; 150 returned", "coffee 5, milk 5, oat 1, water 5"], why: "Oat is checked like any ingredient; milk being available does not help." },
    ],
    invalid: [],
  },
  'lld-38': {
    id: 'lld-38',
    index: 0,
    change: "Add a review step.",
    ops: ops('lld-38', { "move": "to may also be 'in-review' (the original scenarios already treat a bare 'review' as an unknown status): in-progress → in-review, in-review → done or in-progress (in-progress → done still allowed). Only the creator may approve in-review → done: \"refused: only <creator> can approve <task>\".", "list": "status may also be 'in-review'." }),
    refusal: `${contract('lld-38')?.refusal ?? ''}`,
    cases: [
      { name: 'work goes through review and the creator approves', kind: 'example', input: [{"op": "create", "id": "T1", "title": "Write spec", "creator": "ann", "priority": "high", "due": 5, "dependsOn": []}, {"op": "create", "id": "T2", "title": "Build", "creator": "ann", "priority": "medium", "due": 9, "dependsOn": ["T1"]}, {"op": "assign", "task": "T1", "to": "bob", "by": "ann"}, {"op": "move", "task": "T1", "to": "in-progress", "by": "bob"}, {"op": "move", "task": "T1", "to": "in-review", "by": "bob"}, {"op": "move", "task": "T1", "to": "done", "by": "bob"}, {"op": "move", "task": "T1", "to": "in-progress", "by": "ann"}, {"op": "move", "task": "T1", "to": "in-review", "by": "bob"}, {"op": "list", "status": "in-review", "sort": "due"}, {"op": "move", "task": "T1", "to": "done", "by": "ann"}, {"op": "history", "task": "T1"}], expected: ["T1: Write spec (high, due 5)", "T2: Build (medium, due 9) after T1", "T1 assigned to bob", "T1: todo → in-progress", "T1: in-progress → in-review", "refused: only ann can approve T1", "T1: in-review → in-progress", "T1: in-progress → in-review", "T1 [in-review, high, due 5]", "T1: in-review → done | T2 unblocked", "T1: created by ann; ann: assigned to bob; bob: todo → in-progress; bob: in-progress → in-review; ann: in-review → in-progress; bob: in-progress → in-review; ann: in-review → done"], why: 'The assignee cannot approve their own work; sending back to in-progress is allowed.' },
      { name: 'review is reachable only from in-progress', kind: 'edge', input: [{"op": "create", "id": "T1", "title": "Fix", "creator": "ann", "priority": "low", "due": 2, "dependsOn": []}, {"op": "move", "task": "T1", "to": "in-review", "by": "ann"}, {"op": "move", "task": "T1", "to": "in-progress", "by": "ann"}, {"op": "move", "task": "T1", "to": "in-review", "by": "ann"}, {"op": "move", "task": "T1", "to": "todo", "by": "ann"}, {"op": "overdue", "day": 3}], expected: ["T1: Fix (low, due 2)", "refused: T1 cannot go from todo to in-review", "T1: todo → in-progress", "T1: in-progress → in-review", "refused: T1 cannot go from in-review to todo", "overdue on day 3: T1 (due 2)"], why: 'The workflow table decides which moves exist.' },
    ],
    invalid: [],
  },
  'lld-39': {
    id: 'lld-39',
    index: 0,
    change: "Premium members may message 2nd-degree people.",
    ops: ops('lld-39', { "join": "Optional premium: boolean. Output adds \" [premium]\" for premium members.", "message": "A premium sender may also message people at degree 2; otherwise only direct connections." }),
    refusal: `${contract('lld-39')?.refusal ?? ''}`,
    cases: [
      { name: "premium reaches 2nd degree only", kind: 'example', input: [{"op": "join", "id": "ann", "skills": [], "premium": true}, {"op": "join", "id": "bob", "skills": []}, {"op": "join", "id": "cy", "skills": []}, {"op": "join", "id": "dee", "skills": []}, {"op": "request", "from": "ann", "to": "bob"}, {"op": "accept", "from": "ann", "to": "bob"}, {"op": "request", "from": "bob", "to": "cy"}, {"op": "accept", "from": "bob", "to": "cy"}, {"op": "request", "from": "cy", "to": "dee"}, {"op": "accept", "from": "cy", "to": "dee"}, {"op": "message", "from": "ann", "to": "cy", "text": "hi"}, {"op": "message", "from": "cy", "to": "ann", "text": "hello"}, {"op": "message", "from": "ann", "to": "dee", "text": "hey"}, {"op": "message", "from": "ann", "to": "bob", "text": "yo"}], expected: ["ann joined [premium]", "bob joined", "cy joined", "dee joined", "ann → bob: request sent", "ann and bob are connected", "bob → cy: request sent", "bob and cy are connected", "cy → dee: request sent", "cy and dee are connected", "ann → cy: hi", "refused: cy and ann are not connected", "refused: ann and dee are not connected", "ann → bob: yo"], why: "ann is premium: cy (2nd) is allowed, dee (3rd) is not, and cy (not premium) cannot message ann back." },
    ],
    invalid: [],
  },
  'lld-40': {
    id: 'lld-40',
    index: 0,
    change: "Evict the least frequently used.",
    ops: ops('lld-40', { "config": "policy may also be 'lfu': the victim is the key used fewest times (a put of a new key counts 1, every hit or update adds 1), ties by least recently used. stats lists keys most used first. Output \"LFU cache, capacity <n>\"." }),
    refusal: `${contract('lld-40')?.refusal ?? ''} After the change also: a policy other than lru, fifo or lfu ("Unknown policy").`,
    cases: [
      { name: "the least used key leaves", kind: 'example', input: [{"op": "config", "capacity": 2, "policy": "lfu"}, {"op": "put", "key": "a", "value": 1, "at": 0}, {"op": "put", "key": "b", "value": 2, "at": 1}, {"op": "get", "key": "a", "at": 2}, {"op": "get", "key": "a", "at": 3}, {"op": "get", "key": "b", "at": 4}, {"op": "put", "key": "c", "value": 3, "at": 5}, {"op": "stats"}, {"op": "put", "key": "d", "value": 4, "at": 6}, {"op": "stats"}], expected: ["LFU cache, capacity 2", "put a=1", "put b=2", "get a → 1", "get a → 1", "get b → 2", "put c=3 (evicted b)", "hits 3, misses 0, evictions 1, size 2: a, c", "put d=4 (evicted c)", "hits 3, misses 0, evictions 2, size 2: a, d"], why: "b was used twice, a three times: b leaves; then c (used once) leaves before a." },
      { name: "equal use falls back to least recently used", kind: 'edge', input: [{"op": "config", "capacity": 2, "policy": "lfu"}, {"op": "put", "key": "a", "value": 1, "at": 0}, {"op": "put", "key": "b", "value": 2, "at": 1}, {"op": "put", "key": "c", "value": 3, "at": 2}, {"op": "get", "key": "a", "at": 3}, {"op": "stats"}], expected: ["LFU cache, capacity 2", "put a=1", "put b=2", "put c=3 (evicted a)", "get a → miss", "hits 0, misses 1, evictions 1, size 2: c, b"], why: "a and b were each used once; a is older, so a leaves." },
    ],
    invalid: [{ name: 'unknown policy', input: [{ op: 'config', capacity: 2, policy: 'mru' }], error: 'Unknown policy', why: 'Only lru, fifo and lfu exist; an unknown name must not silently become FIFO.' }],
  },
  'lld-41': {
    id: 'lld-41',
    index: 0,
    change: "Gravity mode (pieces fall to the lowest free row).",
    ops: ops('lld-41', { "start": "Optional gravity: boolean. The description reads \"<n>×<n>, <k> in a row (gravity): ...\".", "move": "In a gravity game the row is ignored: the piece falls to the lowest free row of the column; \"refused: column <c> is full\".", "bot": "In a gravity game the bot only considers the lowest free cell of each column." }),
    refusal: `${contract('lld-41')?.refusal ?? ''}`,
    cases: [
      { name: "pieces fall to the bottom", kind: 'example', input: [{"op": "start", "n": 3, "k": 3, "gravity": true, "players": [{"name": "Ann", "mark": "X", "bot": false}, {"name": "Bob", "mark": "O", "bot": false}]}, {"op": "move", "row": 0, "col": 0}, {"op": "move", "row": 0, "col": 0}, {"op": "move", "row": 0, "col": 1}, {"op": "move", "row": 0, "col": 0}, {"op": "move", "row": 0, "col": 0}, {"op": "move", "row": 0, "col": 2}, {"op": "board"}, {"op": "undo"}, {"op": "board"}], expected: ["3×3, 3 in a row (gravity): Ann (X) vs Bob (O); Ann to move", "Ann X at (2,0); Bob to move", "Bob O at (1,0); Ann to move", "Ann X at (2,1); Bob to move", "Bob O at (0,0); Ann to move", "refused: column 0 is full", "Ann X at (2,2); Ann wins", "O../O../XXX", "undo Ann's X at (2,2); Ann to move", "O../O../XX."], why: "Every move lands on the lowest free row; a full column is refused; undo lifts the last piece." },
      { name: "the bot respects gravity", kind: 'edge', input: [{"op": "start", "n": 3, "k": 3, "gravity": true, "players": [{"name": "Ann", "mark": "X", "bot": false}, {"name": "Bot", "mark": "O", "bot": true}]}, {"op": "move", "row": 0, "col": 1}, {"op": "bot"}, {"op": "move", "row": 0, "col": 1}, {"op": "bot"}, {"op": "board"}], expected: ["3×3, 3 in a row (gravity): Ann (X) vs Bot (O); Ann to move", "Ann X at (2,1); Bot to move", "Bot O at (1,1) [centre]; Ann to move", "Ann X at (0,1); Bot to move", "Bot O at (2,0) [first free]; Ann to move", ".X./.O./OX."], why: "With the centre column full, the first playable cell row by row is (2,0), not (0,0)." },
    ],
    invalid: [],
  },
};
