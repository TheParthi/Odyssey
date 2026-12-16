import type { LineNote, Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = readonly ['upload', string] | readonly ['remove' | 'like' | 'dislike' | 'likes' | 'views', number] | readonly ['watch', number, number, number];
type Answer = number | string | number[] | null;

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 16;
const MAX_ID = 9;
const MAX_LEN = 8;
const MAX_MIN = 9;
const ONE_ID = new Set(['remove', 'like', 'dislike', 'likes', 'views']);

const header = solveNote(
  'creates one VideoSharingPlatform, replays every operation on it in order and returns each call\'s result (null for calls that return nothing)',
  'ops, a list of operations such as ["upload", "123"] or ["watch", 0, 1, 3]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where a class hands out ids, recycles them, and keeps counters per record.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "upload 3141" or "watch 0 1 3".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  const isInt = (s: string | undefined, lo: number, hi: number): boolean => s !== undefined && /^\d+$/.test(s) && Number(s) >= lo && Number(s) <= hi;
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const name = p[0] ?? '';
    const idBad = `${at}: the video id must be a whole number from 0 to ${S(MAX_ID)}.`;
    if (name === 'upload') {
      const video = p[1] ?? '';
      if (p.length !== 2) return err('ops', `${at}: write upload <digits>.`);
      if (!/^\d+$/.test(video) || video.length > MAX_LEN) return err('ops', `${at}: the video must be 1 to ${S(MAX_LEN)} digits 0–9.`);
      ops.push(['upload', video]);
    } else if (name === 'watch') {
      if (p.length !== 4) return err('ops', `${at}: write watch <id> <startMinute> <endMinute>.`);
      if (!isInt(p[1], 0, MAX_ID)) return err('ops', idBad);
      if (!isInt(p[2], 0, MAX_MIN) || !isInt(p[3], 0, MAX_MIN)) return err('ops', `${at}: the minutes must be whole numbers from 0 to ${S(MAX_MIN)}.`);
      const start = Number(p[2]);
      const end = Number(p[3]);
      if (start >= end) return err('ops', `${at}: startMinute must be smaller than endMinute.`);
      ops.push(['watch', Number(p[1]), start, end]);
    } else if (ONE_ID.has(name)) {
      if (p.length !== 2) return err('ops', `${at}: write ${name} <id>.`);
      if (!isInt(p[1], 0, MAX_ID)) return err('ops', idBad);
      ops.push([name as 'remove' | 'like' | 'dislike' | 'likes' | 'views', Number(p[1])]);
    } else {
      return err('ops', `${at}: start with upload, remove, watch, like, dislike, likes or views.`);
    }
  }
  return { ok: true, input: { ops } };
}

interface Rec {
  readonly text: string;
  readonly views: number;
  readonly likes: number;
  readonly dislikes: number;
}

/** The free-id list (heap) as the array, the stored videos as the table, the id in use marked. */
function draw(v: Readonly<Record<string, unknown>>): Viz {
  const videos = v['this.videos'] instanceof Map ? (v['this.videos'] as Map<number, Rec>) : new Map<number, Rec>();
  const free = Array.isArray(v['this.free']) ? (v['this.free'] as number[]) : [];
  const table = [...videos].map(([id, r]) => [`id ${S(id)}`, `"${r.text}" · ${S(r.views)} views · ${S(r.likes)} up / ${S(r.dislikes)} down`] as const);
  const idVal = v['id'];
  const aVal = v['a'];
  const id = typeof idVal === 'number' ? idVal : typeof aVal === 'number' ? aVal : null;
  return hashViz(free, table, null, id === null ? null : `id ${S(id)}`, id === null ? null : videos.has(id));
}

type Row = readonly [string] | readonly [string, string, string, string, string, string];

/** Pairs each listing line with its note, so the line numbers can never drift. */
function build(rows: ReadonlyArray<Row>): { listing: string; notes: LineNote[] } {
  const notes: LineNote[] = [header];
  rows.forEach((r, k) => {
    if (k > 0 && r.length === 6) notes.push(N(k + 1, r[1], r[2], r[3], r[4], r[5]));
  });
  return { listing: rows.map((r) => r[0]).join('\n'), notes };
}

const SOLVE: ReadonlyArray<Row> = [
  ['function solve({ ops }) {'],
  ['  const vsp = new VideoSharingPlatform();', 'Creates the platform object, vsp.', 'Every operation must reach the same object, which remembers all videos.', 'new runs the constructor once, before any operation.', 'Plain maps inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'],
  ['  const out = [];', 'Starts the empty list out for the results.', 'The judge checks one result per operation, null for the silent ones.', 'Each pass of the loop pushes exactly one entry.', 'Printing results one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'],
  ['  for (const [name, a, b, c] of ops) {', 'Takes the next operation: its name and up to three arguments a, b, c.', 'Operations must run in the given order; the platform\'s state depends on it.', 'Array destructuring; unused arguments are simply undefined.', 'Indexing op[0], op[1] … works but reads worse.', 'Replaying a script of method calls.'],
  ["    if (name === 'upload') {", 'Checks whether this is an upload.', 'Each operation name maps to one method.', 'Compares the name text.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      out.push(vsp.upload(a));', 'Uploads video a and saves the id it was given.', 'upload returns the new video\'s id, which the judge checks.', 'a is the video as a string of digits.', 'Ignoring the id would hide which slot was reused.', 'Recording a method\'s return value.'],
  ["    } else if (name === 'remove') {", 'Takes the remove branch.', 'remove deletes a video and frees its id.', 'Reached only when the name is remove.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      vsp.remove(a);', 'Removes video a, if it exists.', 'Its id becomes free for the next upload.', 'a is the video id; a missing id is ignored by the method.', 'Checking existence here would duplicate the method\'s own check.', 'Calling a method that returns nothing.'],
  ['      out.push(null);', 'Records null for a call that returns nothing.', 'Every operation gets one result slot, as the judge expects.', 'push appends null to out.', 'Skipping silent calls would shift every later answer.', 'Keeping results aligned with operations.'],
  ["    } else if (name === 'watch') {", 'Takes the watch branch.', 'watch counts a view and returns part of the video.', 'Reached only when the name is watch.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      out.push(vsp.watch(a, b, c));', 'Watches video a from minute b to minute c and saves the clip.', 'The clip text (or "-1") is the result the judge checks.', 'a is the id, b the start minute and c the end minute.', 'Returning only the view count would answer a different question.', 'Recording a method\'s return value.'],
  ["    } else if (name === 'like') {", 'Takes the like branch.', 'like adds one like to a video.', 'Reached only when the name is like.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      vsp.like(a);', 'Adds a like to video a, if it exists.', 'Likes are counted per video.', 'a is the video id.', 'Merging like and dislike into one method with a flag is possible but less clear.', 'Calling a method that returns nothing.'],
  ['      out.push(null);', 'Records null for the like call.', 'like returns nothing, but still takes one result slot.', 'push appends null to out.', 'Skipping it would shift every later answer.', 'Keeping results aligned with operations.'],
  ["    } else if (name === 'dislike') {", 'Takes the dislike branch.', 'dislike adds one dislike to a video.', 'Reached only when the name is dislike.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      vsp.dislike(a);', 'Adds a dislike to video a, if it exists.', 'Dislikes are counted separately from likes.', 'a is the video id.', 'A shared counter with +1 / -1 would lose the two totals.', 'Calling a method that returns nothing.'],
  ['      out.push(null);', 'Records null for the dislike call.', 'dislike returns nothing, but still takes one result slot.', 'push appends null to out.', 'Skipping it would shift every later answer.', 'Keeping results aligned with operations.'],
  ["    } else if (name === 'likes') {", 'Takes the likes-and-dislikes branch.', 'This query reads both counters of a video.', 'Reached only when the name is likes.', 'A lookup table from name to method would also work.', 'Dispatching on an operation name.'],
  ['      out.push(vsp.getLikesAndDislikes(a));', 'Saves video a\'s [likes, dislikes], or [-1] if it is missing.', 'The pair is the result the judge checks.', 'a is the video id.', 'Two separate getters would need two calls.', 'Recording a method\'s return value.'],
  ['    } else {'],
  ['      out.push(vsp.getViews(a));', 'Saves video a\'s view count, or -1 if it is missing.', 'The only operation left is views.', 'a is the video id.', 'An extra else-if for views would make an unreachable else.', 'Recording a method\'s return value.'],
  ['    }'],
  ['  }'],
  ['  return out;', 'Returns the results, one per operation.', 'All operations have been replayed in order.', 'out holds numbers, strings, arrays and nulls.', 'Returning only the non-null results would lose their positions.', 'The end of a replayed sequence of calls.'],
  ['}'],
  ['class VideoSharingPlatform {', 'Declares the VideoSharingPlatform class.', 'The problem asks for one object that keeps videos and their counters between calls.', 'The class body holds only methods; the state is set in the constructor.', 'Separate global maps would also work but are not a design.', 'Design questions that wrap state behind methods.'],
];

const COMMON: ReadonlyArray<Row> = [
  ['  watch(id, start, end) {', 'Defines watch(id, start, end).', 'A view of part of a video is counted and that part is returned.', 'Receives the id and the start and end minutes.', 'Separating "count a view" and "get a clip" would let callers forget one.', 'A query that also updates state.'],
  ['    const v = this.videos.get(id);', 'Looks up the video record v for this id.', 'Every later step needs the record, or to know it is missing.', 'Map.get returns the record or undefined, in O(1).', 'has followed by get costs two lookups.', 'Fetching a record by key.'],
  ['    if (v === undefined) {', 'Checks whether the video is missing.', 'A missing video is answered with the text "-1".', 'undefined from get means no such id.', 'Throwing an error would not match the expected output.', 'Guarding against a missing key.'],
  ["      return '-1';", 'Returns the text "-1" for a missing video.', 'watch returns a string, so the failure value is a string too.', 'Nothing is counted.', 'Returning an empty string would look like a real empty clip.', 'A sentinel for "not found".'],
  ['    }'],
  ['    v.views++;', 'Adds one view to the video.', 'Every successful watch counts as a view.', 'The record in the map is changed in place.', 'A separate views map would need a second lookup.', 'Updating a counter in a stored record.'],
  ['    return v.text.slice(start, Math.min(end, v.text.length - 1) + 1);', 'Returns the minutes from start to end, both included, cut off at the last minute.', 'Each digit is one minute of video; an end past the video stops at its last minute.', 'slice excludes its end, hence + 1; Math.min clamps end to the last index.', 'substring would work the same here.', 'Taking an inclusive, clamped range of a string.'],
  ['  }'],
  ['  like(id) {', 'Defines like(id).', 'A like is counted on an existing video.', 'Receives the video id.', 'A general "react(id, kind)" method is possible but less clear.', 'A command method that changes state.'],
  ['    const v = this.videos.get(id);', 'Looks up the video record v.', 'The like is stored on the record.', 'Map.get returns the record or undefined.', 'has followed by get costs two lookups.', 'Fetching a record by key.'],
  ['    if (v !== undefined) {', 'Checks that the video exists.', 'Likes on a missing video are ignored.', 'undefined means no such id.', 'Creating a record for a missing id would invent a video.', 'Guarding against a missing key.'],
  ['      v.likes++;', 'Adds one like to the record.', 'The likes counter is part of the record.', 'Changes the stored record in place.', 'A separate likes map works too, with another lookup.', 'Updating a counter in a stored record.'],
  ['    }'],
  ['  }'],
  ['  dislike(id) {', 'Defines dislike(id).', 'A dislike is counted on an existing video.', 'Receives the video id.', 'A shared method with a flag would merge it with like.', 'A command method that changes state.'],
  ['    const v = this.videos.get(id);', 'Looks up the video record v.', 'The dislike is stored on the record.', 'Map.get returns the record or undefined.', 'has followed by get costs two lookups.', 'Fetching a record by key.'],
  ['    if (v !== undefined) {', 'Checks that the video exists.', 'Dislikes on a missing video are ignored.', 'undefined means no such id.', 'Creating a record for a missing id would invent a video.', 'Guarding against a missing key.'],
  ['      v.dislikes++;', 'Adds one dislike.', 'The dislikes counter is part of the record.', 'Changes the stored record in place.', 'A separate dislikes map works too, with another lookup.', 'Updating a counter in a stored record.'],
  ['    }'],
  ['  }'],
  ['  getLikesAndDislikes(id) {', 'Defines getLikesAndDislikes(id).', 'Both counters are read in one call.', 'Receives the video id and returns an array.', 'Returning an object { likes, dislikes } would not match the expected output.', 'A read-only query on one record.'],
  ['    const v = this.videos.get(id);', 'Looks up the video record v.', 'Both counters live on the record.', 'Map.get returns the record or undefined.', 'has followed by get costs two lookups.', 'Fetching a record by key.'],
  ['    if (v === undefined) {', 'Checks whether the video is missing.', 'A missing video is answered with [-1].', 'undefined means no such id.', 'Returning [0, 0] would hide that the video is gone.', 'Guarding against a missing key.'],
  ['      return [-1];', 'Returns [-1] for a missing video.', 'The result is still an array, with one -1 in it.', 'A one-element array literal.', 'Returning -1 alone would change the result\'s type.', 'A sentinel for "not found".'],
  ['    }'],
  ['    return [v.likes, v.dislikes];', 'Returns the pair [likes, dislikes].', 'Both counters are asked for, in that order.', 'Builds a fresh two-element array.', 'Returning the record itself would expose the stored object.', 'Reading out counters.'],
  ['  }'],
  ['  getViews(id) {', 'Defines getViews(id).', 'The view count is read in one call.', 'Receives the video id and returns a number.', 'Folding it into getLikesAndDislikes would change that method\'s answer.', 'A read-only query on one record.'],
  ['    const v = this.videos.get(id);', 'Looks up the video record v.', 'The views counter lives on the record.', 'Map.get returns the record or undefined.', 'has followed by get costs two lookups.', 'Fetching a record by key.'],
  ['    if (v === undefined) {', 'Checks whether the video is missing.', 'A missing video is answered with -1.', 'undefined means no such id.', 'Returning 0 would hide that the video is gone.', 'Guarding against a missing key.'],
  ['      return -1;', 'Returns -1 for a missing video.', 'No real view count is negative, so -1 is a safe marker.', 'A plain whole-number value.', 'Returning null would not match the expected output.', 'A sentinel for "not found".'],
  ['    }'],
  ['    return v.views;', 'Returns the video\'s view count.', 'Every successful watch added one.', 'Reads the counter from the record.', 'Counting watches from a log would be slower.', 'Reading out a counter.'],
  ['  }'],
  ['}'],
];

const BRUTE: ReadonlyArray<Row> = [
  ...SOLVE,
  ['  constructor() {', 'Runs when a new platform is created.', 'The platform must start with no videos.', 'It takes no arguments.', 'Creating the map lazily on the first upload adds a check to every call.', 'Setting up an object\'s state once.'],
  ['    this.videos = new Map();', 'Starts this.videos, a map from id to the video\'s record.', 'Each record keeps the text and its views, likes and dislikes together.', 'A Map gives O(1) lookups by id.', 'Four parallel maps (text, views, likes, dislikes) work too but repeat every lookup.', 'Keeping records in a hash map keyed by id.'],
  ['  }'],
  ['  upload(video) {', 'Defines upload(video).', 'A new video must get the smallest id not in use.', 'Receives the video as a string of digits and returns its id.', 'Letting the caller choose the id would break the "smallest free id" rule.', 'Allocating ids in a design problem.'],
  ['    let id = 0;', 'Starts the search for a free id at 0.', 'The smallest free id is wanted, so the search goes upward from the bottom.', 'id will stop at the first number not in the map.', 'Remembering freed ids would avoid this search (the optimal version).', 'A linear search for the first free slot.'],
  ['    while (this.videos.has(id)) {', 'Repeats while id belongs to a stored video.', 'A used id cannot be given out again.', 'Map.has is O(1); the loop runs once per used id below the answer.', 'Scanning a boolean array of used slots is the same idea.', 'Linear probing for a free slot.'],
  ['      id++;', 'Moves on to the next id.', 'This one is taken.', 'id grows by one.', 'Jumping ahead would risk skipping a free id.', 'Advancing a linear search.'],
  ['    }'],
  ["    this.videos.set(id, { text: video, views: 0, likes: 0, dislikes: 0 });", 'Stores the new video under id with all counters at zero.', 'A new upload has no views, likes or dislikes yet.', 'set adds the record; the object holds the text and three counters.', 'Keeping old counters from a removed video with the same id would be wrong.', 'Creating a record in a hash map.'],
  ['    return id;', 'Returns the id the video was given.', 'The caller needs it for every later call on this video.', 'A plain whole-number value.', 'Returning the record would expose internal state.', 'Returning a newly allocated id.'],
  ['  }'],
  ['  remove(id) {', 'Defines remove(id).', 'A video is deleted along with all its counters.', 'Receives the video id; a missing id is not an error.', 'Marking the record "deleted" instead would keep the id busy.', 'Deleting a record.'],
  ['    this.videos.delete(id);', 'Deletes the video stored under id, if there is one.', 'Its id is free again, and its counters disappear with it.', 'Map.delete does nothing for a missing key.', 'Checking has first would only add a lookup.', 'Deleting a key from a hash map.'],
  ['  }'],
  ...COMMON,
];

const OPTIMAL: ReadonlyArray<Row> = [
  ...SOLVE,
  ['  constructor() {', 'Runs when a new platform is created.', 'The platform starts with no videos and no freed ids.', 'It takes no arguments.', 'Creating the fields lazily adds checks to every call.', 'Setting up an object\'s state once.'],
  ['    this.videos = new Map();', 'Starts this.videos, a map from id to the video\'s record.', 'Each record keeps the text and its views, likes and dislikes together.', 'A Map gives O(1) lookups by id.', 'Four parallel maps work too but repeat every lookup.', 'Keeping records in a hash map keyed by id.'],
  ['    this.free = [];', 'Starts this.free, a min-heap of ids that were freed by remove.', 'The smallest freed id must be found quickly.', 'An array laid out as a binary heap: the smallest value is always at index 0.', 'A sorted array costs O(n) per insert; an ordered set is not built into JavaScript.', 'A priority queue of recycled ids.'],
  ['    this.nextId = 0;', 'Starts this.nextId, the smallest id never given out.', 'When no freed id is waiting, the next new id is this one.', 'Grows by one each time it is used.', 'Searching upward from 0 (the brute force) costs O(n) per upload.', 'A counter for fresh ids.'],
  ['  }'],
  ['  upload(video) {', 'Defines upload(video).', 'A new video must get the smallest id not in use.', 'Receives the digits and returns the new id.', 'Letting the caller choose the id would break the rule.', 'Allocating ids in a design problem.'],
  ['    const id = this.takeId();', 'Gets the smallest free id from takeId.', 'Every id below nextId is either in use or in the heap, so the heap top or nextId is the answer.', 'takeId pops the heap or uses nextId.', 'Inlining the heap code here would make upload hard to read.', 'Delegating id allocation to a helper.'],
  ["    this.videos.set(id, { text: video, views: 0, likes: 0, dislikes: 0 });", 'Stores the new video under id with all counters at zero.', 'A new upload starts with no views, likes or dislikes.', 'set adds the record object.', 'Reusing an old record for a recycled id would keep stale counters.', 'Creating a record in a hash map.'],
  ['    return id;', 'Returns the id the video was given.', 'The caller needs it for later calls.', 'A plain whole-number value.', 'Returning the record would expose internal state.', 'Returning a newly allocated id.'],
  ['  }'],
  ['  remove(id) {', 'Defines remove(id).', 'A video is deleted and its id recycled.', 'Receives the video id; a missing id is ignored.', 'Marking it deleted would keep the id busy.', 'Deleting a record and recycling its key.'],
  ['    if (this.videos.has(id)) {', 'Checks that the video exists.', 'Only a real video\'s id may go into the free heap; a missing id must not be added twice.', 'Map.has is O(1).', 'Deleting without the check would push ids that were never in use.', 'Guarding against a missing key.'],
  ['      this.videos.delete(id);', 'Deletes the video and its counters.', 'Removed videos must answer -1 from now on.', 'Map.delete drops the record.', 'Clearing the fields but keeping the key would still look present.', 'Deleting a key from a hash map.'],
  ['      this.freeId(id);', 'Puts the id into the free heap.', 'The next upload may need to reuse it.', 'freeId pushes and sifts it up.', 'Lowering nextId would not work when bigger ids are still in use.', 'Recycling a key.'],
  ['    }'],
  ['  }'],
  ...COMMON.slice(0, -1),
  ['  takeId() {', 'Defines takeId(), which returns the smallest id not in use.', 'upload needs the smallest free id.', 'Pops the heap if it has ids, otherwise uses nextId.', 'Scanning ids from 0 costs O(n) per upload.', 'Popping the minimum of a binary heap.'],
  ['    const h = this.free;', 'Names the heap h for short.', 'The heap lines below read it many times.', 'h is the same array object, so changes go to this.free.', 'Writing this.free every time is longer.', 'A local alias for a field.'],
  ['    if (h.length === 0) {', 'Checks whether no freed id is waiting.', 'Then the smallest free id is the first never used one.', 'An empty array has length 0.', 'Pushing nextId into the heap first would be extra work.', 'The empty case of a priority queue.'],
  ['      this.nextId += 1;', 'Moves nextId past the id about to be handed out.', 'That id will be in use from now on.', 'Adds one to the counter.', 'nextId++ inside the return would hide the side effect.', 'Advancing a fresh-id counter.'],
  ['      return this.nextId - 1;', 'Returns the fresh id, one below the new nextId.', 'That is the id that was nextId before this call.', 'A subtraction, no further change.', 'Storing the old value in a variable first is the same.', 'Handing out a fresh id.'],
  ['    }'],
  ['    const top = h[0];', 'Reads top, the smallest freed id, at the root.', 'It is the answer; the heap must now be repaired without it.', 'In a min-heap the root is the minimum.', 'Searching the array for the minimum costs O(n).', 'Reading the minimum of a binary heap.'],
  ['    const last = h.pop();', 'Removes the last heap entry, last.', 'It will fill the hole left at the root.', 'pop shortens the array by one.', 'Shifting every entry left (shift) costs O(n) and breaks the heap shape.', 'The first half of a heap pop.'],
  ['    if (h.length > 0) {', 'Checks whether anything is left after the pop.', 'If the root was the only entry, the heap is now empty and needs no repair.', 'A test on the heap length.', 'Skipping the check would put last back into an empty heap.', 'The single-element case of a heap pop.'],
  ['      h[0] = last;', 'Moves last into the root.', 'The heap shape is kept; only its order may now be wrong at the top.', 'A plain assignment.', 'Rebuilding the whole heap would cost O(n).', 'Refilling the root before sifting down.'],
  ['      let at = 0;', 'Starts at, the position of the value sinking down, at the root.', 'Sift-down starts where the order may be broken.', 'Index 0 is the root.', 'Recursion would do the same with call frames.', 'Starting a sift-down.'],
  ['      while (2 * at + 1 < h.length) {', 'Repeats while position at has at least one child.', 'A value with no children cannot sink further.', 'The left child of at is 2·at + 1.', 'Recursing until a leaf is the same.', 'The loop of a heap sift-down.'],
  ['        let kid = 2 * at + 1;', 'Picks the left child, kid.', 'The smaller child is the one that may move up.', 'Children of at sit at 2·at + 1 and 2·at + 2.', 'Comparing both children inline makes the line hard to read.', 'Locating children in an array heap.'],
  ['        if (kid + 1 < h.length && h[kid + 1] < h[kid]) {', 'Checks whether a right child exists and is smaller.', 'Swapping with the smaller child keeps the heap order.', 'Both tests must hold; && stops early if there is no right child.', 'Always using the left child would break the heap.', 'Choosing the smaller child in a sift-down.'],
  ['          kid = kid + 1;', 'Switches to the right child.', 'It is the smaller one.', 'kid moves one place right.', 'Tracking both children in two variables is longer.', 'Choosing the smaller child in a sift-down.'],
  ['        }'],
  ['        if (h[at] <= h[kid]) {', 'Checks whether the sinking value is already no larger than its smaller child.', 'Then the heap order holds and sifting can stop.', 'A single comparison.', 'Continuing to the bottom anyway would waste steps.', 'The stop test of a sift-down.'],
  ['          break;', 'Stops sifting down here.', 'The heap is in order again.', 'Leaves the while loop.', 'Setting at past the end would stop it too, less clearly.', 'Early exit from a sift-down.'],
  ['        }'],
  ['        [h[at], h[kid]] = [h[kid], h[at]];', 'Swaps the sinking value with its smaller child.', 'The smaller child moves up, keeping every parent no larger than its children.', 'Array destructuring swaps in one line.', 'A temporary variable does the same in three lines.', 'One step of a heap sift-down.'],
  ['        at = kid;', 'Follows the sinking value to its new place.', 'It may still be larger than its new children.', 'at becomes the child index.', 'Restarting from the root would repeat work.', 'Advancing a sift-down.'],
  ['      }'],
  ['    }'],
  ['    return top;', 'Returns the smallest freed id.', 'It is the smallest id not in use: every smaller id is in use.', 'top was read before the heap was repaired.', 'Returning h[0] now would return the next one instead.', 'Finishing a heap pop.'],
  ['  }'],
  ['  freeId(id) {', 'Defines freeId(id), which adds an id to the free heap.', 'remove recycles ids through it.', 'Pushes and sifts up.', 'Inserting into a sorted array costs O(n).', 'Pushing onto a binary heap.'],
  ['    const h = this.free;', 'Names the heap h for short.', 'The sift-up lines read it many times.', 'Same array object as this.free.', 'Writing this.free each time is longer.', 'A local alias for a field.'],
  ['    h.push(id);', 'Adds the id at the end of the heap.', 'The heap shape stays complete; only the order may break.', 'push appends to the array.', 'Inserting at the right sorted position costs O(n).', 'The first half of a heap push.'],
  ['    let at = h.length - 1;', 'Starts at, the position of the new id, at the end.', 'Sift-up starts from where the new value was placed.', 'The last index of the array.', 'Recursion would do the same with call frames.', 'Starting a sift-up.'],
  ['    while (at > 0 && h[(at - 1) >> 1] > h[at]) {', 'Repeats while the new id is smaller than its parent.', 'A smaller child must move above its parent to keep the order.', 'The parent of at is (at − 1) >> 1, i.e. halved and rounded down.', 'Math.floor((at - 1) / 2) is the same as the shift.', 'The loop of a heap sift-up.'],
  ['      const up = (at - 1) >> 1;', 'Finds up, the parent\'s position.', 'The new id swaps with it.', 'Shifting right by one halves and rounds down.', 'Math.floor((at - 1) / 2) is equivalent.', 'Locating a parent in an array heap.'],
  ['      [h[at], h[up]] = [h[up], h[at]];', 'Swaps the new id with its parent.', 'The smaller value moves up one level.', 'Array destructuring swaps in one line.', 'A temporary variable does the same in three lines.', 'One step of a heap sift-up.'],
  ['      at = up;', 'Follows the new id to its new place.', 'It may still be smaller than its new parent.', 'at becomes the parent index.', 'Restarting from the end would repeat work.', 'Advancing a sift-up.'],
  ['    }'],
  ['  }'],
  ['}'],
];

const formatAnswer = (x: Answer): string => (x === null ? 'null' : typeof x === 'string' ? JSON.stringify(x) : Array.isArray(x) ? `[${x.map(S).join(', ')}]` : S(x));

export const designVideoSharingPlatform = problem<In, Answer[]>({
  id: 'design-video-sharing-platform',
  title: 'Design Video Sharing Platform',
  source: restCredit(676, 'Design Video Sharing Platform', [
    tufPage('design-video-sharing-platform', 'Design Video Sharing Platform'),
    doocs(2254, 'Design Video Sharing Platform'),
    leetcode('design-video-sharing-platform', 2254, 'Design Video Sharing Platform'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0676'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "upload <digits>", "remove <id>", "watch <id> <start> <end>", "like <id>", "dislike <id>", "likes <id>", "views <id>". Videos of 1 to ${S(MAX_LEN)} digits; ids 0 to ${S(MAX_ID)}; minutes 0 to ${S(MAX_MIN)} with start < end. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; videos of 1–${S(MAX_LEN)} digits; ids 0–${S(MAX_ID)}; minutes 0–${S(MAX_MIN)} with start < end. If a watch starts past the video's last minute the clip is empty (the original never asks that). (The original allows 10⁵ calls and videos up to 10⁵ minutes in total.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const slots: Array<{ text: string; views: number; likes: number; dislikes: number } | null> = [];
    const out: Answer[] = [];
    const live = (id: number): { text: string; views: number; likes: number; dislikes: number } | null => slots[id] ?? null;
    for (const op of ops) {
      if (op[0] === 'upload') {
        const hole = slots.indexOf(null);
        const id = hole === -1 ? slots.length : hole;
        slots[id] = { text: op[1], views: 0, likes: 0, dislikes: 0 };
        out.push(id);
      } else if (op[0] === 'watch') {
        const r = live(op[1]);
        if (r === null) {
          out.push('-1');
        } else {
          r.views += 1;
          let clip = '';
          for (let m = op[2]; m <= op[3] && m < r.text.length; m++) clip += r.text[m] ?? '';
          out.push(clip);
        }
      } else {
        const r = live(op[1]);
        if (op[0] === 'remove') {
          if (r !== null) slots[op[1]] = null;
          out.push(null);
        } else if (op[0] === 'like' || op[0] === 'dislike') {
          if (r !== null) {
            if (op[0] === 'like') r.likes += 1;
            else r.dislikes += 1;
          }
          out.push(null);
        } else if (op[0] === 'likes') {
          out.push(r === null ? [-1] : [r.likes, r.dislikes]);
        } else {
          out.push(r === null ? -1 : r.views);
        }
      }
    }
    return out;
  },
  format: (o) => o.map(formatAnswer).join(', '),
  pic: (v) => draw(v),
  brute: {
    name: 'Search upward from 0 for a free id',
    idea: 'Keep every video in a hash map from id to its record. To upload, try ids 0, 1, 2, … until one is not in the map. Everything else is a single map lookup. Simple, but an upload may walk past every stored video: O(n) per upload.',
    watch: ['name', 'a', 'b', 'c', 'id', 'v', 'this.videos', 'out'],
    ...build(BRUTE),
    complexity: { time: 'O(n) per upload, O(1) otherwise', space: 'O(n + L)', reason: 'An upload may test every id in use before finding a free one; other calls are one map lookup (watch also copies its clip). n videos and L stored digits are kept.' },
  },
  optimal: {
    name: 'Hash map of records plus a min-heap of freed ids',
    idea: 'Keep the records in a hash map, a counter nextId for ids never used, and a min-heap of ids freed by remove. The smallest free id is either the heap\'s top or nextId, since every id below nextId is in use or in the heap. Upload and remove become O(log n).',
    watch: ['name', 'a', 'b', 'c', 'id', 'v', 'this.videos', 'this.free', 'this.nextId', 'top', 'last', 'at', 'kid', 'up', 'out'],
    ...build(OPTIMAL),
    complexity: { time: 'O(log n) per upload and remove, O(1) otherwise', space: 'O(n + L)', reason: 'upload and remove each do one heap pop or push of O(log n) swaps; the rest are O(1) map lookups (watch also copies its clip). The map, heap and stored digits take O(n + L).' },
  },
  teaching: {
    statement: 'Design a video sharing platform. Each video is a string of digits, one digit per minute. upload(video) stores it under the smallest id not currently in use (ids of removed videos can be reused) and returns that id. remove(id) deletes the video if it exists. watch(id, start, end) adds a view and returns the minutes from start to end inclusive, stopping at the last minute, or "-1" if the video does not exist. like(id) and dislike(id) add to the counters of an existing video. getLikesAndDislikes(id) returns [likes, dislikes] or [-1]; getViews(id) returns the views or -1.',
    inputFormat: 'ops: one operation per line, for example "upload 31415", "watch 0 1 3", "like 0", "likes 0", "views 0", "remove 0".',
    outputFormat: 'One result per operation, comma-separated: an id, a quoted clip, [likes, dislikes], a view count, or null for remove, like and dislike.',
    intuition: 'Everything per video is a hash-map lookup by id. The only hard part is "smallest unused id": ids above every id ever used are fresh (a counter), and ids below it that are free must have been removed, so keep those in a min-heap.',
    bruteForce: 'Search ids upward from 0 on each upload: O(n) per upload, O(1) for the other calls.',
    optimal: 'A min-heap of freed ids plus a fresh-id counter: O(log n) per upload and remove, O(1) for the rest.',
    edgeCases: ['Id 0 is a real id: the first upload gets 0, and a removed 0 is reused first.', 'watch with an end past the video stops at its last minute.', 'Calls on a removed or never-made id: watch gives "-1", likes gives [-1], views gives -1, the rest do nothing.', 'A recycled id starts fresh: no old views or likes.', 'A one-minute video ("7") watched from 0 gives "7".'],
    mistakes: ['Always handing out a growing counter, never reusing removed ids.', 'Keeping old counters when an id is reused.', 'Treating end as exclusive, or not clamping it to the last minute.', 'Pushing an id onto the free heap when remove is called for a missing video.'],
    hints: ['Which free ids can be below the highest id ever handed out, and how did they become free?', 'What structure gives the smallest of a changing set of numbers quickly?'],
    interview: 'Clarify id reuse, inclusive minutes and what missing ids return. Present the map of records first, then the id-allocation problem: counter plus min-heap (or an ordered set in languages that have one). Mention that removed ids that were never used must not enter the heap.',
  },
  examples: [
    {
      name: 'Every call on a live and a removed video',
      raw: { ops: 'upload 31415\nupload 2718\nwatch 0 1 3\nwatch 1 2 9\nlike 0\nlike 0\ndislike 0\nlikes 0\nviews 0\nremove 1\nwatch 1 0 1\nlikes 1\nviews 1\nlike 1\ndislike 1' },
      why: 'Shows each operation on a live video, an end minute clamped to the last digit, and the "-1" answers after video 1 is removed.',
    },
    {
      name: 'Recycled ids come back smallest first',
      raw: { ops: 'upload 1\nupload 22\nupload 333\nupload 4444\nremove 0\nremove 2\nremove 1\nremove 3\nupload 5\nupload 66\nupload 777\nupload 8888\nupload 9' },
      why: 'All four ids are freed in a mixed order; new uploads get 0, 1, 2, 3 back in increasing order, and only then the fresh id 4.',
    },
    {
      name: 'Freed out of order, then a missing remove',
      raw: { ops: 'upload 90\nupload 81\nupload 72\nremove 2\nremove 0\nremove 1\nupload 6\nremove 5\nviews 0' },
      why: 'Id 0 is freed after the larger id 2, so it has to rise to the top of the heap; removing id 5, which never existed, must change nothing.',
    },
    { name: 'Query an empty platform', raw: { ops: 'views 0' }, why: 'The smallest input: id 0 is asked about before any upload, so the answer is -1.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    const kinds = ['remove', 'watch', 'like', 'dislike', 'likes', 'views'];
    for (let k = 0; k < n; k++) {
      if (rand() < 0.35) {
        let digits = '';
        const len = randInt(rand, 1, 6);
        for (let d = 0; d < len; d++) digits += S(randInt(rand, 0, 9));
        lines.push(`upload ${digits}`);
        continue;
      }
      const kind = kinds[randInt(rand, 0, kinds.length - 1)] ?? 'views';
      const id = randInt(rand, 0, 4);
      if (kind === 'watch') {
        const start = randInt(rand, 0, 5);
        lines.push(`watch ${S(id)} ${S(start)} ${S(randInt(rand, start + 1, Math.min(MAX_MIN, start + 5)))}`);
      } else {
        lines.push(`${kind} ${S(id)}`);
      }
    }
    return { ops: lines.join('\n') };
  },
});
