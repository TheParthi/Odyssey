import type { Parsed, Viz } from '../../../types.js';
import { N, S, doocs, err, intValue, leetcode, page, problem, randInt, restCredit, solveNote, type Vars } from '../kit.js';

interface In {
  readonly ip: string;
  readonly n: number;
}

const SPACE = 4294967296;

const header = solveNote(
  'returns the fewest CIDR blocks that together cover exactly the n addresses starting at ip, in address order',
  'ip and n',
  'A plain function: one loop that cuts off one block per pass.',
  'Writing firewall or routing rules for a run of addresses as compactly as possible.',
);

function toNumber(ip: string): number {
  return ip.split('.').reduce((acc, p) => acc * 256 + Number(p), 0);
}

function toDotted(x: number): string {
  return [Math.floor(x / 16777216) % 256, Math.floor(x / 65536) % 256, Math.floor(x / 256) % 256, x % 256].join('.');
}

function cidrPic(v: Vars, input: In): Viz {
  const x = typeof v['x'] === 'number' && v['x'] < SPACE ? v['x'] : toNumber(input.ip);
  const rows = [{ label: `address x = ${toDotted(x)}`, value: x }];
  const size = typeof v['step'] === 'number' ? v['step'] : typeof v['size'] === 'number' ? v['size'] : null;
  if (size !== null && size < SPACE) rows.push({ label: `block size (${S(size)} addresses)`, value: size });
  if (typeof v['left'] === 'number') rows.push({ label: 'addresses still to cover', value: v['left'] });
  return { kind: 'bits', width: 32, rows, hot: size !== null && size < SPACE ? 1 : 0 };
}

export const ipToCidr = problem<In, string[]>({
  id: 'ip-to-cidr',
  title: 'IP to CIDR',
  source: restCredit(412, 'IP to CIDR', [
    page('TakeUForward practice page: "IP to CIDR"', 'https://takeuforward.org/practice/dsa/ip-to-cidr'),
    doocs(751, 'IP to CIDR'),
    leetcode('ip-to-cidr', 751, 'IP to CIDR'),
  ]),
  family: 'bits',
  catalogueIds: ['t0412'],
  fields: [
    { name: 'ip', label: 'Start address', hint: 'An IPv4 address a.b.c.d, each part 0 to 255 with no leading zeros, e.g. 10.0.0.6.' },
    { name: 'n', label: 'How many addresses, n', hint: 'A whole number from 1 to 1000. The run ip, ip + 1, …, ip + n − 1 must stay inside 255.255.255.255.' },
  ],
  limits: 'n from 1 to 1000, as in the original; every address from ip to ip + n − 1 must be a valid IPv4 address.',
  parse(raw): Parsed<In> {
    const ip = (raw['ip'] ?? '').trim();
    if (ip === '') return err('ip', 'Enter an IPv4 address such as 10.0.0.6.');
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(ip);
    if (m === null) return err('ip', `"${ip}" is not four numbers separated by dots.`);
    for (const p of m.slice(1)) {
      if (p.length > 1 && p.startsWith('0')) return err('ip', `The part "${p}" has a leading zero.`);
      if (Number(p) > 255) return err('ip', `The part ${p} is over 255.`);
    }
    const n = intValue(raw['n'], 'n', 1, 1000);
    if (!n.ok) return n;
    if (toNumber(ip) + n.input > SPACE) return err('n', `Starting at ${ip}, ${S(n.input)} addresses would run past 255.255.255.255.`);
    return { ok: true, input: { ip, n: n.input } };
  },
  oracle({ ip, n }) {
    const a = toNumber(ip);
    const b = a + n;
    const out: string[] = [];
    const cover = (lo: number, prefix: number): void => {
      const size = 2 ** (32 - prefix);
      if (lo + size <= a || lo >= b) return;
      if (lo >= a && lo + size <= b) {
        out.push(`${toDotted(lo)}/${S(prefix)}`);
        return;
      }
      cover(lo, prefix + 1);
      cover(lo + size / 2, prefix + 1);
    };
    cover(0, 0);
    return out;
  },
  format: (o) => JSON.stringify(o),
  pic: cidrPic,
  brute: {
    name: 'Try every block size, largest first',
    idea: 'At the current address, try prefix lengths /0, /1, /2, … in turn: the block of size 2^(32 − len) can be used if the address is a multiple of that size (the block starts there) and it does not reach past the addresses left. The first one that fits is the largest; write it down, jump past it, repeat. Each block may test up to 33 sizes.',
    watch: ['x', 'left', 'len', 'size', 'out'],
    listing: `function solve({ ip, n }) {
  const parts = ip.split('.').map(Number);
  let x = ((parts[0] * 256 + parts[1]) * 256 + parts[2]) * 256 + parts[3];
  let left = n;
  const out = [];
  let len = 0;
  let size = 0;
  while (left > 0) {
    for (len = 0; len <= 32; len++) {
      size = 2 ** (32 - len);
      if (x % size === 0 && size <= left) {
        break;
      }
    }
    out.push([Math.floor(x / 16777216), Math.floor(x / 65536) % 256, Math.floor(x / 256) % 256, x % 256].join('.') + '/' + len);
    x += size;
    left -= size;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Splits the address into its four numbers, parts.', 'Each part is one byte of the 32-bit address.', 'split(".") then Number turns "10.0.0.6" into [10, 0, 0, 6].', 'parseInt per part works the same.', 'Parsing a dotted IPv4 address.'),
      N(3, 'Combines the four bytes into one number x.', 'Blocks are about the address as a 32-bit number: alignment and counting need arithmetic.', 'Multiplying by 256 shifts left by one byte; plain arithmetic stays exact up to 2^32 where << would turn negative.', 'Shifts with << 24 would overflow JavaScript\'s signed 32-bit range for addresses from 128.0.0.0.', 'Packing bytes into an integer.'),
      N(4, 'Sets left, how many addresses still need covering.', 'The blocks must cover exactly n addresses, no more.', 'Starts at n and shrinks by each block\'s size.', 'Tracking the end address instead gives the same checks.', 'A countdown of remaining work.'),
      N(5, 'Creates out, the list of blocks.', 'Each pass adds one block, in address order.', 'An empty array of strings like "10.0.0.8/30".', 'Collecting pairs and formatting at the end works too.', 'Collecting results of a greedy loop.'),
      N(6, 'Declares len, the prefix length being tried.', 'A /len block holds 2^(32 − len) addresses; smaller len means bigger block.', 'Declared up front so every step can show it.', 'Declaring it in the for header hides it after the loop, but it is needed there.', 'Loop variables declared up front.'),
      N(7, 'Declares size, the number of addresses in a /len block.', 'It is compared with the alignment of x and with left.', 'Recomputed for every len tried.', 'Computing it with shifts fails for 2^32 in 32-bit maths.', 'A derived value kept beside its loop counter.'),
      N(8, 'Keeps cutting blocks while addresses remain.', 'Each pass covers the start of what is left with one block.', 'left > 0 is false exactly when all n addresses are covered.', 'Looping until x reaches the end address is equivalent.', 'The main loop of a greedy cover.'),
      N(9, 'Tries prefix lengths from /0 (the whole address space) down to /32 (one address).', 'Bigger blocks come first, so the first that fits is the largest usable one.', 'len rises from 0 to 32; size halves each time.', 'The optimal approach reads the largest aligned size straight from the lowest set bit.', 'Searching candidates from best to worst.'),
      N(10, 'Computes the block size for this prefix, 2^(32 − len).', 'A /len block fixes the first len bits and lets the other 32 − len vary.', '2 ** k is exact for these powers in JavaScript numbers.', '1 << k breaks for k ≥ 31.', 'Size of a CIDR block from its prefix.'),
      N(11, 'Checks that a block of this size can start at x and fits in what is left.', 'A CIDR block must start at a multiple of its size, and must not cover addresses beyond the run.', 'x % size === 0 tests the alignment; size <= left tests the fit.', 'Checking only the fit would produce blocks that do not start at x.', 'The two rules of a valid CIDR block.'),
      N(12, 'Stops at the first size that fits.', 'Sizes were tried largest first, so this is the biggest usable block.', 'break leaves the for loop with len and size set.', 'Continuing would find only smaller blocks.', 'Taking the first hit of an ordered search.'),
      N(15, 'Writes the block as a.b.c.d/len and adds it to out.', 'The answer lists each block in CIDR notation.', 'Division and % 256 take x apart into its four bytes again.', 'x >>> 24 and & 255 do the same with bit operations.', 'Formatting an address back to dotted form.'),
      N(16, 'Moves x past the block just written.', 'The next block starts right after this one.', 'x grows by the block size.', 'Recomputing x from the start each time is wasteful.', 'Advancing a cursor in a greedy cover.'),
      N(17, 'Reduces left by the addresses just covered.', 'Fewer addresses remain for the next block.', 'left shrinks by the block size; it never goes below 0 because size <= left.', 'Comparing x with ip + n would avoid this variable.', 'Updating a countdown.'),
      N(19, 'Returns the blocks.', 'They cover exactly the n addresses with as few blocks as possible.', 'out lists them in address order.', 'Sorting is unnecessary: they were produced from low to high.', 'Returning a greedy cover.'),
    ],
    complexity: { time: 'O(33 · B)', space: 'O(B)', reason: 'B blocks are written (at most about 2·log₂ n + 2) and each tries up to 33 prefix lengths; out holds the B blocks.' },
  },
  optimal: {
    name: 'Lowest set bit gives the largest aligned block',
    idea: 'The largest block that can start at x has the size of x\'s lowest set bit (x & −x): x is a multiple of it and of nothing bigger. If that block is larger than the addresses left, halve it until it fits. Write it down, jump past it, repeat. No sizes are tried in vain from the top.',
    watch: ['x', 'left', 'step', 'out'],
    listing: `function solve({ ip, n }) {
  let x = 0;
  let left = n;
  let step = 0;
  const out = [];
  for (const p of ip.split('.')) {
    x = x * 256 + Number(p);
  }
  while (left > 0) {
    step = x === 0 ? 4294967296 : (x & -x) >>> 0;
    while (step > left) {
      step /= 2;
    }
    out.push([x >>> 24, (x >>> 16) & 255, (x >>> 8) & 255, x & 255].join('.') + '/' + (32 - Math.log2(step)));
    x += step;
    left -= step;
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the address number x at 0.', 'The four parts are folded into it one byte at a time.', 'x will hold the address as an unsigned 32-bit value.', 'Reading all four parts in one expression works too (the brute force does).', 'An accumulator for parsing.'),
      N(3, 'Sets left, how many addresses still need covering.', 'Blocks must not go past ip + n − 1.', 'Starts at n and shrinks by each block.', 'Comparing with an end address is equivalent.', 'A countdown of remaining work.'),
      N(4, 'Declares step, the size of the block chosen at x.', 'Declared up front so every step can show it.', 'Always a power of two between 1 and 2^32.', 'Keeping the prefix length instead needs conversions both ways.', 'Loop variables declared up front.'),
      N(5, 'Creates out, the list of blocks.', 'One block is added per pass, in address order.', 'An empty array of CIDR strings.', 'Collecting [address, length] pairs first works too.', 'Collecting results of a greedy loop.'),
      N(6, 'Takes each dotted part p of the address.', 'Each part is one byte, most significant first.', 'split(".") gives four strings.', 'A regular expression could pull the four parts out at once.', 'Parsing a dotted address.'),
      N(7, 'Shifts x left by one byte and adds the part.', 'After four parts x is the 32-bit address.', 'x * 256 instead of x << 8 keeps the value positive above 2^31.', 'x << 8 | p turns negative for addresses from 128.0.0.0.', 'Packing bytes into an integer.'),
      N(9, 'Keeps cutting blocks while addresses remain.', 'Each pass covers the next stretch with one block.', 'left > 0 ends the loop once all n are covered.', 'A for loop with no counter would read worse.', 'The main loop of a greedy cover.'),
      N(10, 'Takes the lowest set bit of x as the largest block that can start at x.', 'x is a multiple of its lowest set bit and of no larger power of two, so no bigger block is aligned at x.', 'x & −x isolates that bit in two\'s complement; >>> 0 reads it unsigned; x = 0 is aligned to everything, so 2^32.', 'Trying sizes from 2^32 down (the brute force) finds the same block after many tests.', 'The lowbit trick, x & −x.'),
      N(11, 'Checks whether the block reaches past the addresses left.', 'A block may cover only addresses in the run.', 'step > left compares the block with what remains.', 'Using >= here would wrongly shrink a block that fits exactly.', 'Clamping a choice to a budget.'),
      N(12, 'Halves the block.', 'Half of an aligned block is still aligned at x, so it stays valid.', 'Division by 2 keeps step a power of two.', 'step >>= 1 breaks when step is 2^32.', 'Shrinking a power-of-two block.'),
      N(14, 'Writes the block as a.b.c.d/prefix and adds it to out.', 'The prefix length is 32 minus the number of free low bits, log₂(step).', '>>> 24, >>> 16 and >>> 8 with & 255 pull out the bytes; >>> treats x as unsigned.', 'Division and % 256 (the brute force) give the same bytes.', 'Formatting a CIDR block.'),
      N(15, 'Moves x past the block.', 'The next block starts right after this one.', 'x grows by step.', 'Rebuilding x from the start each time would be wasteful.', 'Advancing a cursor in a greedy cover.'),
      N(16, 'Reduces left by the addresses just covered.', 'Fewer addresses remain for the next block.', 'left shrinks by step; it stays ≥ 0 because step <= left.', 'Comparing x with the end address avoids this variable.', 'Updating a countdown.'),
      N(18, 'Returns the blocks.', 'They cover the run exactly, with the fewest blocks possible.', 'out lists them in address order.', 'No sort is needed: blocks were produced from low to high.', 'Returning a greedy cover.'),
    ],
    complexity: { time: 'O(log n + 32)', space: 'O(log n)', reason: 'Each block at least halves the alignment problem, so about 2·log₂ n + 2 blocks are written; the halving loop runs at most 32 times in total for the first block. out holds the blocks.' },
  },
  teaching: {
    statement: 'A CIDR block a.b.c.d/k is the set of 2^(32 − k) IPv4 addresses that share the first k bits of a.b.c.d; its first address must be a multiple of the block size. You are given a start address ip and a count n. Return the shortest list of CIDR blocks that together cover exactly the addresses ip, ip + 1, …, ip + n − 1 and nothing else, listed from the lowest address up.',
    inputFormat: 'ip: an IPv4 address a.b.c.d with parts 0–255. n: a whole number from 1 to 1000.',
    outputFormat: 'A list of strings in CIDR notation like "10.0.0.8/30", in increasing address order.',
    intuition: 'Read the address as a 32-bit number. Greedily cover from the left: the biggest block starting at x is set by x\'s lowest set bit (alignment), and it must also fit in what is left (budget). Taking the biggest valid block each time gives the fewest blocks.',
    bruteForce: 'At each block, try prefix lengths /0 to /32 and take the first aligned block that fits: up to 33 tests per block.',
    optimal: 'At each block, step = lowest set bit of x (x & −x, or 2^32 for x = 0), halved until it fits in left; write x/(32 − log₂ step), advance x and reduce left.',
    edgeCases: ['n = 1 → a single /32 block.', 'An aligned run such as 192.168.1.0 with n = 256 → one /24 block.', 'Start address 0.0.0.0 is aligned to every size, so only the count limits the first block.', 'A run ending at 255.255.255.255: x reaches 2^32 after the last block and the loop stops.'],
    mistakes: ['Using signed 32-bit shifts (<<, >>) on addresses above 127.255.255.255 and getting negative numbers.', 'Choosing a block that fits the count but does not start at a multiple of its size.', 'Forgetting that x = 0 has no lowest set bit (x & −x is 0).', 'Rounding the count down to a power of two and ignoring alignment.'],
    hints: ['Which block sizes can start at the address 12 (binary 1100)?', 'Write the start address in binary: what does its lowest 1 bit tell you?'],
    interview: 'Convert to a 32-bit integer first and say how you will avoid signed overflow. Explain why greedy (largest aligned block that fits) is minimal, then give the lowbit trick.',
  },
  examples: [
    { name: 'Unaligned start', raw: { ip: '10.0.0.6', n: '9' }, why: 'Four blocks of sizes 2, 4, 2, 1: alignment limits the first, the count limits the rest.' },
    { name: 'One aligned block', raw: { ip: '192.168.1.0', n: '256' }, why: 'The start is a multiple of 256 and exactly 256 addresses are needed: one /24.' },
    { name: 'Zero address, one address', raw: { ip: '0.0.0.0', n: '1' }, why: 'n = 1 is the smallest case, and 0 has no set bit, so the block starts at 2^32 and halves down to 1.' },
    { name: 'Up to the very last address', raw: { ip: '255.255.255.250', n: '6' }, why: 'Values above 2^31 must stay unsigned; the run ends at 255.255.255.255 with a /31 and a /30.' },
    { name: 'Across a byte boundary', raw: { ip: '172.16.3.250', n: '300' }, why: 'The run crosses from 172.16.3.x into 172.16.4.x and needs blocks of many sizes.' },
  ],
  generate(rand) {
    const r = rand();
    const parts = [randInt(rand, 0, 255), randInt(rand, 0, 255), randInt(rand, 0, 255), randInt(rand, 0, 255)];
    if (r < 0.1) parts.splice(0, 4, 0, 0, 0, randInt(rand, 0, 3));
    else if (r < 0.2) parts.splice(0, 4, 255, 255, randInt(rand, 250, 255), randInt(rand, 0, 255));
    else if (r < 0.4) parts[3] = (parts[3] ?? 0) - ((parts[3] ?? 0) % 16);
    const ip = parts.join('.');
    const room = SPACE - toNumber(ip);
    const n = Math.min(room, rand() < 0.3 ? randInt(rand, 1, 8) : randInt(rand, 1, 1000));
    return { ip, n: S(n) };
  },
});
