import type { Parsed, SourceCredit, Viz } from '../../../types.js';
import { N, S, err, gridViz, intValue, problem, randInt, solveNote, type Vars } from '../../rest/kit.js';

interface Op {
  readonly kind: 'alloc' | 'free';
  readonly n: number;
}

interface In {
  readonly size: number;
  readonly ops: Op[];
}

const TITLE = 'First-Fit Allocator (Odyssey original)';
const MAX_SIZE = 32;
const MAX_OPS = 10;

const source: SourceCredit = {
  credit: '"First-Fit Allocator" — an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Memory Allocation)" row (t1064), which has no public statement. Not TakeUForward\'s problem; Odyssey\'s statement, data and code are its own.',
  links: [{ label: 'TakeUForward row: "Practice (Memory Allocation)" (topic only; no statement on the page)', url: 'https://takeuforward.org/practice/dsa/practice-memory-allocation', relation: 'related' }],
  opened: false,
};

const header = solveNote(
  'runs a list of alloc and free requests against a memory pool of size cells and returns one result line per request',
  'size, the number of cells in the pool, and ops, the requests in order',
  'The pool is simulated with plain arrays; addresses are cell numbers starting at 0.',
  'What malloc / free and the new / delete operators do underneath, and why memory gets fragmented.',
);

/** Owner of each cell (block start, or -1 when free), rebuilt from whichever state the step shows. */
function cellsOf(v: Vars, size: number): number[] {
  if (Array.isArray(v['mem'])) return (v['mem'] as unknown[]).map((x) => (typeof x === 'number' ? x : -1));
  const cells = new Array<number>(size).fill(-1);
  if (Array.isArray(v['blocks'])) {
    for (const b of v['blocks'] as Array<{ start?: unknown; len?: unknown }>) {
      if (typeof b.start === 'number' && typeof b.len === 'number') cells.fill(b.start, b.start, b.start + b.len);
    }
  }
  return cells;
}

/** The pool as one row of cells: the start address of the block using each cell, or · when free. */
function picture(v: Vars, input: In): Viz {
  const cells = cellsOf(v, input.size);
  const i = typeof v['i'] === 'number' ? v['i'] : typeof v['at'] === 'number' ? v['at'] : -1;
  return gridViz([cells.map((c) => (c === -1 ? '·' : S(c)))], {
    rowLabels: ['pool'],
    colLabels: cells.map((_, j) => S(j)),
    tones: [cells.map((c, j) => (j === i ? 'on' : c === -1 ? 'muted' : 'done'))],
    depsLabel: 'each used cell shows the address of the block it belongs to; · is free',
  });
}

export const firstFitAllocator = problem<In, string>({
  id: 'first-fit-allocator',
  title: TITLE,
  source,
  family: 'array',
  catalogueIds: ['t1064'],
  fields: [
    { name: 'size', label: 'Pool size', hint: `Number of memory cells, 1 to ${S(MAX_SIZE)}.` },
    { name: 'ops', label: 'Requests', hint: `1 to ${S(MAX_OPS)} lines, each "alloc k" (k cells) or "free a" (the block at address a).`, multiline: true },
  ],
  limits: `Pool of 1–${S(MAX_SIZE)} cells; 1–${S(MAX_OPS)} requests; alloc asks for 1 to size cells; free names an address from 0 to size − 1. These are Odyssey's own limits (the TakeUForward row has no statement).`,
  parse(raw): Parsed<In> {
    const size = intValue(raw['size'], 'size', 1, MAX_SIZE);
    if (!size.ok) return size;
    const lines = (raw['ops'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
    if (lines.length === 0) return err('ops', 'Enter at least one request, such as "alloc 3".');
    if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} requests is over the limit of ${S(MAX_OPS)}.`);
    const ops: Op[] = [];
    for (const [j, line] of lines.entries()) {
      const m = /^(alloc|free)\s+(\d+)$/i.exec(line);
      if (m === null) return err('ops', `Line ${S(j + 1)} ("${line}") should be "alloc k" or "free a" with a whole number.`);
      const kind = (m[1] ?? '').toLowerCase() === 'alloc' ? 'alloc' : 'free';
      const n = Number(m[2]);
      if (kind === 'alloc' && (n < 1 || n > size.input)) return err('ops', `Line ${S(j + 1)}: alloc must ask for 1 to ${S(size.input)} cells.`);
      if (kind === 'free' && n > size.input - 1) return err('ops', `Line ${S(j + 1)}: free must name an address from 0 to ${S(size.input - 1)}.`);
      ops.push({ kind, n });
    }
    return { ok: true, input: { size: size.input, ops } };
  },
  oracle({ size, ops }) {
    const used = new Map<number, number>();
    const lines: string[] = [];
    for (const { kind, n } of ops) {
      if (kind === 'free') {
        lines.push(used.delete(n) ? 'ok' : 'invalid');
        continue;
      }
      const taken = [...used].sort((x, y) => x[0] - y[0]);
      let at = 0;
      let found = -1;
      for (const [s, len] of taken) {
        if (s - at >= n) break;
        at = s + len;
      }
      if (size - at >= n) found = at;
      if (found === -1) lines.push('null');
      else {
        used.set(found, n);
        lines.push(S(found));
      }
    }
    return lines.join('\n');
  },
  format: (o) => o,
  pic: picture,
  brute: {
    name: 'A map of every cell, scanned from address 0',
    idea: 'Keep one array entry per memory cell holding the start address of the block that uses it, or -1 when free. To allocate k cells, walk the cells from 0 counting the current run of free ones, and take the first run that reaches k. To free, check that the address really starts a block, then clear its cells. Simple, but every request walks cells one by one, so a big pool with few blocks is slow.',
    watch: ['i', 'run', 'mem'],
    listing: `function solve({ size, ops }) {
  const mem = new Array(size).fill(-1);
  const out = [];
  for (const { kind, n } of ops) {
    if (kind === 'alloc') {
      let run = 0;
      let at = -1;
      for (let i = 0; i < size; i++) {
        run = mem[i] === -1 ? run + 1 : 0;
        if (run === n) {
          at = i - n + 1;
          break;
        }
      }
      if (at === -1) {
        out.push('null');
        continue;
      }
      mem.fill(at, at, at + n);
      out.push(String(at));
      continue;
    }
    if (mem[n] !== n) {
      out.push('invalid');
      continue;
    }
    for (let i = n; i < size && mem[i] === n; i++) {
      mem[i] = -1;
    }
    out.push('ok');
  }
  return out.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Creates the cell map: one entry per cell, all free (-1).', 'The allocator must know which cells are in use.', 'A used cell will hold the address where its block starts, so a block can be found and cleared later.', 'A bitmap of used / free bits is the compact real-world version.', 'Modelling memory as an array of cells.'),
      N(3, 'Starts the empty result list.', 'Each request produces exactly one result line.', 'An array of text lines.', 'Printing results directly is what a console program would do.', 'Collecting output to check it.'),
      N(4, 'Takes the requests one at a time, in order.', 'Allocations and frees change the pool, so order matters.', 'Destructuring gives the request kind and its number n.', 'An index loop works the same.', 'Processing a sequence of commands.'),
      N(5, 'Checks whether this request is an allocation.', 'Allocations and frees need different work.', 'kind is either "alloc" or "free".', 'A switch on kind reads the same.', 'Dispatching on a command type.'),
      N(6, 'Starts the count of consecutive free cells at 0.', 'A block needs n free cells in a row, not just n free cells anywhere.', 'run is reset whenever a used cell interrupts the free stretch.', 'Recording the start of the run instead works the same.', 'Counting a current streak.'),
      N(7, 'Marks "no place found yet" with -1.', 'The scan may end without finding room.', '-1 can never be a real address.', 'Returning from inside a helper function avoids the marker.', 'A sentinel for "not found".'),
      N(8, 'Walks the cells from address 0 upwards.', 'First fit means the lowest address where the block fits.', 'i runs over every cell until a fit is found.', 'Starting where the last search stopped is the "next fit" policy.', 'A linear scan for a free run.'),
      N(9, 'Extends the free run if cell i is free, otherwise resets it to 0.', 'Only an unbroken stretch of free cells can hold the block.', 'A conditional expression updates run in one line.', 'Storing run lengths per cell would let later scans skip ahead.', 'Maintaining a streak counter.'),
      N(10, 'Checks whether the free run has reached the requested size.', 'The first time it does, the block fits here.', 'run === n exactly, so the block ends at cell i.', 'Waiting for the longest run would be "worst fit"; the smallest fitting run would be "best fit".', 'Stopping at the first fit.'),
      N(11, 'Works out the block\'s start address.', 'The run ends at i and is n cells long.', 'Start = i − n + 1.', 'Tracking the run\'s start directly would avoid this subtraction.', 'Computing a range start from its end.'),
      N(12, 'Stops scanning the cells.', 'First fit takes the first place found; looking further is wasted work.', 'break leaves the cell loop.', 'Carrying on would find later fits that first fit ignores.', 'Early exit from a search.'),
      N(15, 'Checks whether no free run was long enough.', 'Then the request cannot be met: out of memory.', 'at is still the -1 marker.', 'Even with enough free cells in total, scattered holes can make this happen: fragmentation.', 'Handling a failed search.'),
      N(16, 'Records "null" for the failed allocation.', 'malloc returns a null pointer when it cannot allocate.', 'The pool is left unchanged.', 'Throwing an out-of-memory error is what new does in C++ and Java.', 'Reporting allocation failure.'),
      N(17, 'Moves on to the next request.', 'Nothing more to do for this one.', 'continue jumps to the next pass.', 'An else around the success path works the same.', 'Early exit from one loop pass.'),
      N(19, 'Marks the block\'s cells as used, each holding the block\'s start address.', 'Later requests must see these cells as taken, and a free must find the whole block.', 'fill(at, at, at + n) writes at into cells at … at + n − 1.', 'A loop over the n cells does the same step by step.', 'Claiming a range of memory.'),
      N(20, 'Records the block\'s address.', 'The caller uses this address to reach the block and later to free it.', 'String turns the address into text.', 'Real allocators return a pointer, which is the same idea.', 'Returning an allocated address.'),
      N(21, 'Moves on to the next request.', 'The allocation is complete.', 'continue skips the free-handling code below.', 'An if / else with both branches nested is the same.', 'Early exit from one loop pass.'),
      N(23, 'Checks whether address n does not start a block.', 'Freeing something that was never allocated, or freeing twice, is an error.', 'Only the first cell of a block holds its own address.', 'Real C programs often crash or corrupt memory here instead of reporting it.', 'Validating a free request.'),
      N(24, 'Records "invalid" for the bad free.', 'The pool must not change on a bad request.', 'Nothing is cleared.', 'Ignoring the request silently would hide a double free bug.', 'Reporting an invalid operation.'),
      N(25, 'Moves on to the next request.', 'Nothing more to do for this one.', 'continue jumps to the next pass.', 'An else around the clearing loop works the same.', 'Early exit from one loop pass.'),
      N(27, 'Walks the block\'s cells from its start while they still belong to it.', 'All the block\'s cells must become free again.', 'The loop stops at the pool end or at the first cell owned by someone else.', 'Storing each block\'s length would let the loop run a fixed number of times.', 'Scanning a range to release it.'),
      N(28, 'Marks cell i free.', 'Its memory can be handed out again.', 'Writes -1 into the cell map.', 'Real allocators also merge the freed hole with free neighbours, which the cell map gets for free.', 'Releasing memory.'),
      N(30, 'Records "ok" for the successful free.', 'Every request reports its outcome.', 'The block\'s cells are free again.', 'free in C returns nothing; the line is here so the run can be checked.', 'Confirming an operation.'),
      N(32, 'Returns one result line per request.', 'The results are in request order.', 'join with a line break puts each result on its own row.', 'Returning the array would hide the order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(q · P)', space: 'O(P)', reason: 'q requests, and each allocation or free may walk all P cells of the pool; the cell map holds P entries.' },
  },
  optimal: {
    name: 'A sorted list of used blocks; look only at the gaps between them',
    idea: 'Keep the used blocks as { start, len } records sorted by address. The free holes are exactly the gaps: before the first block, between neighbours, and after the last. To allocate k cells, walk the blocks in order and take the first gap of at least k; insert the new block there so the list stays sorted. To free, find the block that starts at the address and remove it; the gap grows on its own, so neighbouring holes merge automatically. Work depends on the number of blocks, not on the pool size.',
    watch: ['at', 'slot', 'blocks'],
    listing: `function solve({ size, ops }) {
  const blocks = [];
  const out = [];
  for (const { kind, n } of ops) {
    if (kind === 'alloc') {
      let at = 0;
      let slot = 0;
      while (slot < blocks.length && blocks[slot].start - at < n) {
        at = blocks[slot].start + blocks[slot].len;
        slot++;
      }
      if (size - at < n) {
        out.push('null');
        continue;
      }
      blocks.splice(slot, 0, { start: at, len: n });
      out.push(String(at));
      continue;
    }
    const idx = blocks.findIndex((b) => b.start === n);
    if (idx === -1) {
      out.push('invalid');
      continue;
    }
    blocks.splice(idx, 1);
    out.push('ok');
  }
  return out.join('\\n');
}`,
    notes: [
      header,
      N(2, 'Starts with no used blocks: the whole pool is one free gap.', 'Only the used blocks are stored; the free holes are whatever lies between them.', 'Each block will be a record { start, len }, kept sorted by start.', 'Keeping a free list of holes instead is the other classic design.', 'Tracking allocations as a sorted interval list.'),
      N(3, 'Starts the empty result list.', 'Each request produces exactly one result line.', 'An array of text lines.', 'Printing results directly is what a console program would do.', 'Collecting output to check it.'),
      N(4, 'Takes the requests one at a time, in order.', 'Allocations and frees change the pool, so order matters.', 'Destructuring gives the request kind and its number n.', 'An index loop works the same.', 'Processing a sequence of commands.'),
      N(5, 'Checks whether this request is an allocation.', 'Allocations and frees need different work.', 'kind is either "alloc" or "free".', 'A switch on kind reads the same.', 'Dispatching on a command type.'),
      N(6, 'Sets at, the start of the gap being looked at, to address 0.', 'The first gap begins at the start of the pool.', 'at always points just past the previous block.', 'Storing gap ends instead would work the same.', 'A cursor over free gaps.'),
      N(7, 'Starts at the first used block.', 'The gap in front of blocks[slot] is the one being tested.', 'slot is also where a new block will be inserted.', 'A for loop with an index would do the same.', 'An index into a sorted list.'),
      N(8, 'Keeps moving while there are blocks left and the gap in front of this block is too small.', 'First fit takes the first gap of at least n cells.', 'The gap size is blocks[slot].start − at.', 'Choosing the smallest fitting gap would be "best fit".', 'Searching gaps between sorted intervals.'),
      N(9, 'Moves at to just past the current block.', 'The next gap starts where this block ends.', 'start + len is the first cell after the block.', 'Blocks never overlap, so this only moves forwards.', 'Skipping over an interval.'),
      N(10, 'Moves to the next block.', 'The next gap to test is in front of it.', 'slot increases by one.', 'Forgetting this would loop forever on the same block.', 'Advancing through a list.'),
      N(12, 'Checks whether the gap found is still too small.', 'If the loop ran out of blocks, the last gap runs to the pool end and may be too small.', 'size − at is the room from at to the end of the pool; if the loop stopped early this test always passes.', 'Testing the tail gap separately says the same thing in more lines.', 'Handling a failed search.'),
      N(13, 'Records "null": no gap is large enough.', 'malloc returns a null pointer when it cannot allocate.', 'The block list is left unchanged.', 'Fragmentation can cause this even when the free cells add up to n.', 'Reporting allocation failure.'),
      N(14, 'Moves on to the next request.', 'Nothing more to do for this one.', 'continue jumps to the next pass.', 'An else around the success path works the same.', 'Early exit from one loop pass.'),
      N(16, 'Inserts the new block at position slot.', 'Putting it there keeps the list sorted by address.', 'splice(slot, 0, record) inserts without removing anything.', 'Pushing and sorting again would cost more.', 'Inserting into a sorted list.'),
      N(17, 'Records the block\'s address.', 'The caller uses it to reach and later free the block.', 'String turns the address into text.', 'Real allocators return a pointer, the same idea.', 'Returning an allocated address.'),
      N(18, 'Moves on to the next request.', 'The allocation is complete.', 'continue skips the free-handling code below.', 'An if / else with both branches nested is the same.', 'Early exit from one loop pass.'),
      N(20, 'Looks for the block that starts at address n.', 'Only a block start can be freed.', 'findIndex returns its position, or -1 if no block starts there.', 'A Map from start to length would find it in one step.', 'Looking up an allocation by address.'),
      N(21, 'Checks whether no block starts there.', 'Freeing an address that was never allocated, or freeing twice, is an error.', 'idx is -1 when the search failed.', 'Real C programs may crash or corrupt memory here instead.', 'Validating a free request.'),
      N(22, 'Records "invalid" for the bad free.', 'The pool must not change on a bad request.', 'Nothing is removed.', 'Ignoring it silently would hide a double free bug.', 'Reporting an invalid operation.'),
      N(23, 'Moves on to the next request.', 'Nothing more to do for this one.', 'continue jumps to the next pass.', 'An else around the removal works the same.', 'Early exit from one loop pass.'),
      N(25, 'Removes the block from the list.', 'Its cells join the gap around it, merging with any free neighbours automatically.', 'splice(idx, 1) deletes one record and closes up the list.', 'A free list of holes would need explicit merging here.', 'Releasing an allocation.'),
      N(26, 'Records "ok" for the successful free.', 'Every request reports its outcome.', 'The block is gone from the list.', 'free in C returns nothing; the line is here so the run can be checked.', 'Confirming an operation.'),
      N(28, 'Returns one result line per request.', 'The results are in request order.', 'join with a line break puts each result on its own row.', 'Returning the array would hide the order in the checker.', 'Turning collected output into text.'),
    ],
    complexity: { time: 'O(q · b)', space: 'O(b)', reason: 'q requests, and each one walks or splices a list of at most b used blocks (b ≤ q); the pool size never enters the cost.' },
  },
  teaching: {
    statement: 'This is an Odyssey original, inspired by the topic of TakeUForward\'s "Practice (Memory Allocation)" row, which has no public statement; it is not TakeUForward\'s problem. A memory pool has size cells with addresses 0 to size − 1, all free at the start. Process the requests in order. "alloc k" reserves k consecutive free cells at the lowest address where they fit (first fit) and reports that address, or "null" if no stretch of k free cells exists. "free a" releases the block that starts at address a and reports "ok"; if no block starts at a (never allocated, or already freed), it reports "invalid" and changes nothing.',
    inputFormat: 'size: 1 to 32. ops: 1 to 10 lines, each "alloc k" with 1 ≤ k ≤ size, or "free a" with 0 ≤ a ≤ size − 1.',
    outputFormat: 'One line per request: an address or null for alloc; ok or invalid for free.',
    intuition: 'Free memory is a set of holes between used blocks. First fit walks the holes from the low end and takes the first one big enough. Freeing a block simply turns it back into hole, joining the holes on either side.',
    bruteForce: 'A per-cell map scanned from address 0 for a run of k free cells: O(P) per request for a pool of P cells.',
    optimal: 'A list of used blocks sorted by address; the gaps between them are the holes. O(b) per request for b live blocks, independent of the pool size.',
    edgeCases: ['Fragmentation: enough free cells in total but no single gap of k, so the answer is null.', 'Freeing the same address twice: the second free is invalid.', 'Freeing an address inside a block (not its start) is invalid.', 'Freeing a block between two holes merges all three into one large hole.', 'alloc size equal to the whole pool succeeds only when the pool is empty.'],
    mistakes: ['Counting free cells in total instead of requiring them to be consecutive.', 'Not resetting the free-run counter when a used cell interrupts it.', 'Accepting free at an address that is inside a block.', 'Inserting a new block at the end of the list, which breaks the sorted order the gap walk relies on.'],
    hints: ['Where can a new block of k cells go? What has to be true about the cells it covers?', 'If you only store the used blocks, how do you see the holes?', 'How can you tell the first cell of a block from the others?'],
    interview: 'Compare first fit, next fit, best fit and worst fit; explain external fragmentation (scattered holes) versus internal fragmentation (rounding blocks up); mention free lists, coalescing neighbouring holes, buddy allocators, and that double free and use-after-free are classic memory bugs.',
  },
  examples: [
    { name: 'Holes get reused', raw: { size: '10', ops: 'alloc 3\nalloc 4\nfree 0\nalloc 2\nalloc 5\nfree 5\nfree 3\nalloc 5' }, why: '0 and 3 are handed out; freeing 0 lets "alloc 2" reuse it; 5 cells do not fit until block 3 is freed; 5 is not a block start, so that free is invalid; the last alloc gets 2.' },
    { name: 'Fragmentation', raw: { size: '6', ops: 'alloc 2\nalloc 2\nalloc 2\nfree 0\nfree 4\nalloc 4' }, why: 'Four cells are free (0–1 and 4–5) but not side by side, so "alloc 4" returns null.' },
    { name: 'Double free', raw: { size: '4', ops: 'alloc 4\nfree 0\nfree 0\nalloc 1' }, why: 'The whole pool is taken and released; the second free of 0 is invalid; the next block starts at 0 again.' },
  ],
  generate(rand) {
    const size = rand() < 0.1 ? MAX_SIZE : randInt(rand, 1, rand() < 0.7 ? 12 : MAX_SIZE);
    const count = randInt(rand, 1, rand() < 0.7 ? 6 : MAX_OPS);
    // A small first-fit model of the pool, so most frees name a real block start (and some do not).
    const cells = new Array<number>(size).fill(-1);
    const starts: number[] = [];
    const lines = Array.from({ length: count }, (): string => {
      if (rand() < 0.6 || starts.length === 0) {
        const k = randInt(rand, 1, Math.max(1, Math.min(size, rand() < 0.8 ? 4 : size)));
        let run = 0;
        for (let i = 0; i < size; i++) {
          run = cells[i] === -1 ? run + 1 : 0;
          if (run === k) {
            cells.fill(i - k + 1, i - k + 1, i + 1);
            starts.push(i - k + 1);
            break;
          }
        }
        return `alloc ${S(k)}`;
      }
      if (rand() < 0.75) {
        const a = starts.splice(randInt(rand, 0, starts.length - 1), 1)[0] ?? 0;
        for (let i = a; i < size && cells[i] === a; i++) cells[i] = -1;
        return `free ${S(a)}`;
      }
      return `free ${S(randInt(rand, 0, size - 1))}`;
    });
    return { size: S(size), ops: lines.join('\n') };
  },
});
