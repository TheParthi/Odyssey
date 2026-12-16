import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

type Act = 'new' | 'share' | 'drop';

interface Event {
  readonly act: Act;
  readonly name: string;
}

interface In {
  readonly events: Event[];
}

const TITLE = 'Reference-Counted Objects (Odyssey original)';
const MAX_EVENTS = 12;
const NAMES = ['a', 'b', 'c', 'd'];

const source: SourceCredit = {
  credit: '"Reference-Counted Objects" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Object Lifecycle)" row (t1066), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Object Lifecycle)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-object-lifecycle', relation: 'related' }],
  opened: false,
};

const header = solveNote(
  'replays create, share and drop events on reference-counted objects and returns which objects were destroyed (in order), which are still alive at the end (leaked), and how many events were errors',
  'events, the lifecycle events in order, each an action and an object name',
  'Objects live in a table keyed by name; an object is destroyed the moment its last reference is dropped.',
  'Smart pointers (C++ shared_ptr), Swift and Python memory management, and finding leaks.',
);

/** One row per object ever created: its state at this step. */
function picture(v: Vars, input: In): Viz {
  const names: string[] = [];
  for (const e of input.events) if (e.act === 'new' && !names.includes(e.name)) names.push(e.name);
  const destroyed = Array.isArray(v['destroyed']) ? (v['destroyed'] as unknown[]).map(S) : [];
  const refsOf = (n: string): number | null => {
    if (Array.isArray(v['objects'])) {
      const o = (v['objects'] as Array<{ name?: unknown; refs?: unknown }>).find((x) => x.name === n);
      return o !== undefined && typeof o.refs === 'number' ? o.refs : null;
    }
    if (v['live'] instanceof Map) {
      const o = (v['live'] as Map<string, { refs?: unknown }>).get(n);
      return o !== undefined && typeof o.refs === 'number' ? o.refs : null;
    }
    return null;
  };
  const rows = names.map((n) => {
    if (destroyed.includes(n)) return [n, 'destroyed'];
    const r = refsOf(n);
    return [n, r === null ? 'not created yet' : `alive, ${S(r)} ref${r === 1 ? '' : 's'}`];
  });
  return gridViz(rows.length === 0 ? [['', 'no objects']] : rows, {
    rowLabels: rows.length === 0 ? ['-'] : names.map((_, j) => `object ${S(j)}`),
    colLabels: ['name', 'state'],
    tones: (rows.length === 0 ? [['', '']] : rows).map((r) => ['plain', r[1] === 'destroyed' ? 'off' : r[1]?.startsWith('alive') === true ? 'done' : 'muted']),
    current: typeof v['name'] === 'string' && names.includes(v['name']) ? [names.indexOf(v['name']), 0] : null,
    depsLabel: `errors so far: ${typeof v['errors'] === 'number' ? S(v['errors']) : '0'}`,
  });
}

export const objectLifecycleRefcount = problem<In, string>({
  id: 'object-lifecycle-refcount',
  title: TITLE,
  source,
  family: 'hashing',
  catalogueIds: ['t1066'],
  fields: [{ name: 'events', label: 'Events', hint: `1 to ${S(MAX_EVENTS)} lines, each "new x", "share x" or "drop x", where x is a name of 1 to 6 lower-case letters.`, multiline: true }],
  limits: `1–${S(MAX_EVENTS)} events; names of 1–6 lower-case letters a–z. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const lines = (raw['events'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('events', 'Enter at least one event, such as "new a".');
    if (lines.length > MAX_EVENTS) return err('events', `${S(lines.length)} events is over the limit of ${S(MAX_EVENTS)}.`);
    const events: Event[] = [];
    for (const [j, line] of lines.entries()) {
      const m = /^(new|share|drop)\s+([a-z]{1,6})$/.exec(line);
      if (m === null) return err('events', `Line ${S(j + 1)} ("${line}") should be "new x", "share x" or "drop x" with a name of 1 to 6 lower-case letters.`);
      events.push({ act: m[1] as Act, name: m[2] ?? '' });
    }
    return { ok: true, input: { events } };
  },
  oracle({ events }) {
    const refs = new Map<string, number>();
    const everCreated = new Set<string>();
    const destroyed: string[] = [];
    let errors = 0;
    for (const { act, name } of events) {
      const r = refs.get(name);
      if (act === 'new') {
        if (everCreated.has(name)) errors += 1;
        else {
          everCreated.add(name);
          refs.set(name, 1);
        }
      } else if (r === undefined) errors += 1;
      else if (act === 'share') refs.set(name, r + 1);
      else if (r === 1) {
        refs.delete(name);
        destroyed.push(name);
      } else refs.set(name, r - 1);
    }
    const leaked = [...refs.keys()];
    return `destroyed: ${destroyed.length === 0 ? 'none' : destroyed.join(', ')}; leaked: ${leaked.length === 0 ? 'none' : leaked.join(', ')}; errors: ${S(errors)}`;
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'A plain list of records, searched by name for every event',
    idea: 'Keep every object ever created as a record { name, refs, alive } in a list. For each event, search the list for the record with that name, then apply the lifecycle rules: new creates it with one reference, share adds a reference, drop removes one and destroys the object when none are left. Destroyed records stay in the list as tombstones so their names cannot be reused. Every event scans the list, so m objects and n events cost O(n · m).',
    watch: ['name', 'objects', 'destroyed', 'errors'],
    listing: `function solve({ events }) {
  const objects = [];
  const destroyed = [];
  let errors = 0;
  for (const { act, name } of events) {
    const obj = objects.find((o) => o.name === name);
    if (act === 'new') {
      if (obj !== undefined) {
        errors++;
        continue;
      }
      objects.push({ name, refs: 1, alive: true });
      continue;
    }
    if (obj === undefined || !obj.alive) {
      errors++;
      continue;
    }
    obj.refs += act === 'share' ? 1 : -1;
    if (obj.refs === 0) {
      obj.alive = false;
      destroyed.push(name);
    }
  }
  const leaked = objects.filter((o) => o.alive).map((o) => o.name);
  return 'destroyed: ' + (destroyed.join(', ') || 'none') + '; leaked: ' + (leaked.join(', ') || 'none') + '; errors: ' + errors;
}`,
    notes: [
      header,
      N(2, 'Starts the list of object records empty.', 'Every created object gets one record here, and it is never removed.', 'Each record will be { name, refs, alive }.', 'A Map keyed by name finds records without searching; the optimal version uses one.', 'A table of objects kept as a list.'),
      N(3, 'Starts the list of destroyed objects empty.', 'The answer reports destructions in the order they happened.', 'Names are appended at the moment of destruction.', 'Recording a timestamp per object would give the same order.', 'Logging events as they happen.'),
      N(4, 'Starts the error count at 0.', 'Events on unknown or already destroyed objects are errors.', 'errors grows by one per rejected event.', 'Throwing on the first error would stop the replay.', 'Counting rejected operations.'),
      N(5, 'Replays the events in order.', 'An object\'s state depends on every earlier event.', 'Destructuring gives the action and the object name.', 'An index loop works the same.', 'Simulating a sequence of events.'),
      N(6, 'Searches the list for the record with this name.', 'Every action needs the object\'s current state, if it exists.', 'find walks the list from the front: O(m) for m records.', 'A Map lookup is O(1); this search is what makes the brute force slow.', 'Linear search by key.'),
      N(7, 'Checks whether the event creates an object.', 'Creation is the only action allowed on a name that does not exist yet.', 'act is "new", "share" or "drop".', 'A switch on act reads the same.', 'Dispatching on the event type.'),
      N(8, 'Checks whether that name was already used.', 'A name belongs to one object for the whole run, even after it is destroyed.', 'obj is undefined only for a name never seen before.', 'Allowing reuse after destruction would be a different rule.', 'Rejecting a duplicate creation.'),
      N(9, 'Counts the duplicate creation as an error.', 'Creating the same object twice is a bug in the program being replayed.', 'errors increases by one; nothing else changes.', 'Replacing the old object would silently lose its references.', 'Recording an invalid operation.'),
      N(10, 'Moves on to the next event.', 'Nothing more happens for a rejected event.', 'continue jumps to the next pass.', 'An else around the creation works the same.', 'Early exit from one loop pass.'),
      N(12, 'Creates the object\'s record with one reference, alive.', 'Whoever created the object holds the first reference: the constructor has run.', 'push adds { name, refs: 1, alive: true } to the end of the list.', 'Starting refs at 0 would make the first drop push the count below zero instead of destroying the object.', 'Constructing an object with an initial owner.'),
      N(13, 'Moves on to the next event.', 'Creation is complete.', 'continue skips the share / drop handling below.', 'An if / else chain would nest the rest instead.', 'Early exit from one loop pass.'),
      N(15, 'Checks whether the object does not exist or has already been destroyed.', 'Sharing or dropping a dead object is a use-after-free bug.', 'The tombstone record keeps alive = false after destruction.', 'Without tombstones a destroyed name would look never created.', 'Rejecting use of a dead object.'),
      N(16, 'Counts the bad share or drop as an error.', 'The object cannot be touched, so the event is rejected.', 'errors increases by one.', 'A real program might crash here instead.', 'Recording an invalid operation.'),
      N(17, 'Moves on to the next event.', 'Nothing more happens for a rejected event.', 'continue jumps to the next pass.', 'An else around the rest works the same.', 'Early exit from one loop pass.'),
      N(19, 'Adds a reference for share, removes one for drop.', 'The count is the number of owners still holding the object.', 'A conditional expression picks +1 or -1.', 'Two separate if branches would say the same thing.', 'Updating a reference count.'),
      N(20, 'Checks whether the last reference was just dropped.', 'With no owners left, nobody can use the object again.', 'refs === 0 can only happen right after a drop.', 'Checking refs <= 0 would hide a bug that drove it negative.', 'Detecting the end of an object\'s life.'),
      N(21, 'Marks the object dead.', 'Its destructor has run; the record stays as a tombstone.', 'alive becomes false.', 'Removing the record would let the name be reused.', 'Destroying an object.'),
      N(22, 'Records the destruction.', 'The answer lists destructions in the order they happened.', 'push adds the name to the end of destroyed.', 'Printing a message here is what a destructor demo would do.', 'Logging an event as it happens.'),
      N(25, 'Collects the names of objects still alive at the end: the leaks.', 'Nobody dropped their last reference, so they were never destroyed.', 'filter keeps alive records and map takes their names, in creation order.', 'Scanning once more and pushing names is the same.', 'Finding leaked resources at shutdown.'),
      N(26, 'Returns the summary line.', 'It reports destructions in order, leaks in creation order and the error count.', '|| "none" replaces an empty join (the empty string) with the word none.', 'A template literal would read the same.', 'Formatting a report.'),
    ],
    complexity: { time: 'O(n · m)', space: 'O(m)', reason: 'n events, each searching a list of up to m object records; the list keeps every record, dead ones included.' },
  },
  optimal: {
    name: 'A class with retain / release, and a Map of live objects',
    idea: 'Model the lifecycle with a class: the constructor sets the count to 1, retain() adds a reference, and release() removes one and reports whether the object just died. Keep the live objects in a Map by name, so every event finds its object in one step, and a Set of names ever used so names are never reused. When release() reports death, the object is removed from the Map (it is gone), and whatever is left in the Map at the end has leaked.',
    watch: ['name', 'live', 'destroyed', 'errors'],
    listing: `function solve({ events }) {
  class Obj {
    constructor(name) {
      this.name = name;
      this.refs = 1;
    }
    retain() {
      this.refs++;
    }
    release() {
      this.refs--;
      return this.refs === 0;
    }
  }
  const live = new Map();
  const seen = new Set();
  const destroyed = [];
  let errors = 0;
  for (const { act, name } of events) {
    if (act === 'new') {
      if (seen.has(name)) {
        errors++;
        continue;
      }
      seen.add(name);
      live.set(name, new Obj(name));
      continue;
    }
    const obj = live.get(name);
    if (obj === undefined) {
      errors++;
      continue;
    }
    if (act === 'share') {
      obj.retain();
      continue;
    }
    const gone = obj.release();
    if (gone) {
      live.delete(name);
      destroyed.push(name);
    }
  }
  const leaked = [...live.keys()];
  return 'destroyed: ' + (destroyed.join(', ') || 'none') + '; leaked: ' + (leaked.join(', ') || 'none') + '; errors: ' + errors;
}`,
    notes: [
      header,
      N(2, 'Declares the class Obj, one reference-counted object.', 'The lifecycle rules belong to the object, not to the loop that replays events.', 'Objects of this class carry their name and their reference count.', 'C++ shared_ptr keeps this count in a separate control block.', 'Encapsulating lifecycle state in a class.'),
      N(3, 'Enters the constructor: the start of an object\'s life.', 'A new object is created by one owner, so it starts with one reference.', 'Runs once per new Obj(name).', 'Starting at 0 and requiring an explicit retain is another convention (manual retain counts).', 'Construction: the first lifecycle stage.'),
      N(4, 'Stores the object\'s name.', 'The object knows who it is, which helps when logging its destruction.', 'this.name is a field of the new object.', 'The Map key alone would also identify it.', 'Initialising a field in a constructor.'),
      N(5, 'Sets the reference count to 1.', 'The creator holds the first reference.', 'this.refs is a field of the new object.', 'Forgetting this leaves refs undefined, and ++ makes it NaN.', 'Initialising a counter in a constructor.'),
      N(7, 'Enters retain(): someone else now holds the object too.', 'Sharing must keep the object alive until every holder has let go.', 'Called for each share event.', 'In C++ copying a shared_ptr does this automatically.', 'Taking an extra reference.'),
      N(8, 'Adds one reference.', 'One more owner exists.', 'this.refs increases by one.', 'Returning this would let calls be chained.', 'Incrementing a reference count.'),
      N(10, 'Enters release(): one holder lets go.', 'When the last holder lets go, the object\'s life ends.', 'Called for each drop event on a live object.', 'In C++ a shared_ptr going out of scope does this automatically.', 'Giving up a reference.'),
      N(11, 'Removes one reference.', 'One fewer owner exists.', 'this.refs decreases by one.', 'Guarding against going below 0 is the caller\'s job here: dead objects are not in the Map.', 'Decrementing a reference count.'),
      N(12, 'Reports whether that was the last reference.', 'The caller must know when to destroy the object.', 'true exactly when refs has reached 0.', 'Calling a destroy() method from here is the other common design.', 'Signalling the end of life to the owner.'),
      N(15, 'Creates the Map of live objects, keyed by name.', 'Every event must find its object quickly.', 'get, set and delete are O(1) on average.', 'The brute force searched a list instead.', 'A hash table of live objects.'),
      N(16, 'Creates the Set of every name ever used.', 'A destroyed object leaves the Map, but its name must stay taken.', 'has and add are O(1) on average.', 'Keeping dead objects in the Map as tombstones is the alternative.', 'Remembering identities after deletion.'),
      N(17, 'Starts the list of destroyed objects empty.', 'The answer reports destructions in the order they happened.', 'Names are appended at the moment of destruction.', 'Recording a timestamp per object would give the same order.', 'Logging events as they happen.'),
      N(18, 'Starts the error count at 0.', 'Events on unknown or dead objects are errors.', 'errors grows by one per rejected event.', 'Throwing on the first error would stop the replay.', 'Counting rejected operations.'),
      N(19, 'Replays the events in order.', 'An object\'s state depends on every earlier event.', 'Destructuring gives the action and the object name.', 'An index loop works the same.', 'Simulating a sequence of events.'),
      N(20, 'Checks whether the event creates an object.', 'Creation is handled before any lookup of a live object.', 'act is "new", "share" or "drop".', 'A switch on act reads the same.', 'Dispatching on the event type.'),
      N(21, 'Checks whether the name was ever used before.', 'A name belongs to one object for the whole run.', 'The Set answers in one step, alive or destroyed.', 'Checking only the Map would let a destroyed name be reused.', 'Rejecting a duplicate creation.'),
      N(22, 'Counts the duplicate creation as an error.', 'Creating the same object twice is a bug in the replayed program.', 'errors increases by one; nothing else changes.', 'Replacing the old object would lose its references silently.', 'Recording an invalid operation.'),
      N(23, 'Moves on to the next event.', 'Nothing more happens for a rejected event.', 'continue jumps to the next pass.', 'An else around the creation works the same.', 'Early exit from one loop pass.'),
      N(25, 'Marks the name as used.', 'From now on no other object may take it.', 'add puts the name in the Set.', 'Doing this after the Map insert gives the same result.', 'Recording an identity.'),
      N(26, 'Constructs the object and stores it as live.', 'The constructor runs here, giving it one reference.', 'new Obj(name) calls the constructor; set stores it under its name.', 'A factory function returning a plain record is the non-class version.', 'Creating and registering an object.'),
      N(27, 'Moves on to the next event.', 'Creation is complete.', 'continue skips the share / drop handling below.', 'An if / else chain would nest the rest instead.', 'Early exit from one loop pass.'),
      N(29, 'Looks up the live object with this name.', 'share and drop act on an existing, living object.', 'get returns undefined for unknown or destroyed names.', 'The brute force walked a list here; the Map answers in one step.', 'Hash lookup by key.'),
      N(30, 'Checks whether no live object has this name.', 'Sharing or dropping a missing or dead object is a use-after-free style bug.', 'Destroyed objects were deleted from the Map, so they fail this test too.', 'Tombstones would need an extra alive check here.', 'Rejecting use of a dead object.'),
      N(31, 'Counts the bad share or drop as an error.', 'The object cannot be touched, so the event is rejected.', 'errors increases by one.', 'A real program might crash here instead.', 'Recording an invalid operation.'),
      N(32, 'Moves on to the next event.', 'Nothing more happens for a rejected event.', 'continue jumps to the next pass.', 'An else around the rest works the same.', 'Early exit from one loop pass.'),
      N(34, 'Checks whether the event shares the object.', 'Sharing adds an owner; the only other action left is drop.', 'act is "share" or "drop" here.', 'A ternary choosing the method name would be harder to read.', 'Dispatching on the event type.'),
      N(35, 'Asks the object to take another reference.', 'The new holder keeps it alive.', 'retain() increments refs inside the object.', 'Writing obj.refs++ here would bypass the class.', 'Calling a lifecycle method.'),
      N(36, 'Moves on to the next event.', 'Sharing is complete.', 'continue skips the drop handling below.', 'An else around the drop works the same.', 'Early exit from one loop pass.'),
      N(38, 'Releases one reference and keeps whether the object just died.', 'The decision to destroy comes from the object itself.', 'release() decrements refs and returns true at 0; it is called once and its answer stored.', 'Calling release() inside the if condition works in plain JavaScript, but here a condition must have no side effects.', 'Calling a lifecycle method and using its result.'),
      N(39, 'Checks whether the object has died.', 'Its last owner just let go.', 'gone is the value release() returned.', 'Checking obj.refs === 0 here would duplicate the class\'s rule.', 'Detecting the end of an object\'s life.'),
      N(40, 'Removes the dead object from the live Map.', 'It no longer exists; its memory can be reclaimed.', 'delete removes the name\'s entry; the Set still remembers the name.', 'Keeping it with a flag would need alive checks everywhere.', 'Destroying an object.'),
      N(41, 'Records the destruction.', 'The answer lists destructions in the order they happened.', 'push adds the name to the end of destroyed.', 'A destructor message would be printed here in a demo.', 'Logging an event as it happens.'),
      N(44, 'Collects the names still in the Map at the end: the leaks.', 'Nobody dropped their last reference, so they were never destroyed.', 'A Map keeps insertion order, so the names come out in creation order.', 'Sorting them would also be a reasonable report.', 'Finding leaked resources at shutdown.'),
      N(45, 'Returns the summary line.', 'It reports destructions in order, leaks in creation order and the error count.', '|| "none" replaces an empty join (the empty string) with the word none.', 'A template literal would read the same.', 'Formatting a report.'),
    ],
    complexity: { time: 'O(n)', space: 'O(m)', reason: 'n events, each doing a constant number of average O(1) Map and Set operations; the Set remembers up to m names.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Object Lifecycle)" row, which has no public statement; it is not TakeUForward\'s problem. Replay lifecycle events on reference-counted objects. "new x" creates object x holding one reference (an error if the name x was ever used before). "share x" adds a reference to a live x. "drop x" removes a reference from a live x, and x is destroyed the moment its count reaches 0. A share or drop on a name that does not exist or was already destroyed is an error and changes nothing. Return "destroyed: …; leaked: …; errors: E", listing destroyed objects in the order they died and leaked (still alive) objects in creation order, or none.',
    inputFormat: 'events: 1 to 12 lines, each "new x", "share x" or "drop x", with x a name of 1 to 6 lower-case letters.',
    outputFormat: 'One line: "destroyed: names or none; leaked: names or none; errors: E".',
    intuition: 'An object\'s life runs from its constructor to the moment nobody holds it any more. Count the holders: create sets the count to 1, every share adds one, every drop takes one away, and reaching 0 means destroy now. Whatever never reaches 0 has leaked.',
    bruteForce: 'Keep records in a list and search it by name for every event: O(n · m).',
    optimal: 'A class with constructor / retain / release, a Map of live objects and a Set of used names: O(n) on average.',
    edgeCases: ['Dropping more times than shared: the extra drop finds the object already destroyed, so it is an error.', 'Reusing a name after its object was destroyed is an error.', 'An object created and never dropped is leaked.', 'Sharing an object that was never created is an error.'],
    mistakes: ['Destroying when the count is 1 instead of when it reaches 0.', 'Forgetting that a destroyed object cannot be used again, so its count goes negative.', 'Listing leaks in alphabetical order instead of creation order.', 'Calling a method with side effects inside a condition that gets evaluated twice.'],
    hints: ['What number tells you how many owners an object still has?', 'At which exact event does an object die?', 'How will you remember that a name was used, even after its object is gone?'],
    interview: 'Explain the lifecycle stages (construction, use, destruction), RAII and destructors in C++, reference counting with shared_ptr, why cycles defeat reference counting (and how weak_ptr or a tracing garbage collector fixes it), and how leaks and use-after-free arise.',
  },
  examples: [
    { name: 'Share, then drop twice', raw: { events: 'new a\nshare a\nnew b\ndrop a\ndrop a\nnew c\ndrop b' }, why: 'a dies on its second drop, b on its only drop, and c is never dropped, so it leaks.' },
    { name: 'Every kind of error', raw: { events: 'new x\nnew x\nshare y\ndrop x\ndrop x\nnew x' }, why: 'A second new x, a share of an unknown y, a drop of the destroyed x and reusing the name x are all errors: 4 in total.' },
    { name: 'Nothing destroyed', raw: { events: 'new p\nnew q\nshare p' }, why: 'Nobody drops anything, so both objects leak, listed in creation order.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, rand() < 0.7 ? 7 : MAX_EVENTS);
    const pool = NAMES.slice(0, randInt(rand, 1, NAMES.length));
    const lines = Array.from({ length: n }, (_, k): string => {
      const name = pool[randInt(rand, 0, pool.length - 1)] ?? 'a';
      const r = rand();
      const act = k === 0 || r < 0.35 ? 'new' : r < 0.6 ? 'share' : 'drop';
      return `${act} ${name}`;
    });
    return { events: lines.join('\n') };
  },
});
