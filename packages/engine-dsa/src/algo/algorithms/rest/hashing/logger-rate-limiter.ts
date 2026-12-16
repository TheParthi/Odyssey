import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = [number, string];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 8;
const MAX_T = 100;
const MAX_MSG = 6;
const WORDS = ['a', 'foo', 'bar', 'log', 'ab'];

const header = solveNote(
  'creates one Logger, sends it every (timestamp, message) call in order and returns its true/false answers',
  'ops, a list of [timestamp, message] pairs in time order',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where a class remembers past calls, such as rate limiters, caches and counters.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one call as "timestamp message", one per line (or separated by ;).');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} calls is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  let last = 0;
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Call ${S(i + 1)} ("${line}")`;
    if (parts.length !== 2) return err('ops', `${at} needs exactly a timestamp and a message.`);
    const [ts, msg] = parts as [string, string];
    if (!/^\d+$/.test(ts) || Number(ts) > MAX_T) return err('ops', `${at}: the timestamp must be a whole number from 0 to ${S(MAX_T)}.`);
    if (!/^[a-z]+$/.test(msg) || msg.length > MAX_MSG) return err('ops', `${at}: the message must be 1 to ${S(MAX_MSG)} lowercase letters a–z.`);
    const t = Number(ts);
    if (t < last) return err('ops', `${at}: timestamps must never go down; ${S(t)} comes after ${S(last)}.`);
    last = t;
    ops.push([t, msg]);
  }
  return { ok: true, input: { ops } };
}

/** The calls' timestamps, the current call marked, beside the logger's memory. */
function draw(v: Readonly<Record<string, unknown>>, input: In, table: ReadonlyArray<readonly [string, string]>): Viz {
  const t = v['t'];
  const msg = v['msg'];
  const k = typeof t === 'number' && typeof msg === 'string' ? input.ops.findIndex(([a, b]) => a === t && b === msg) : -1;
  const found = typeof msg === 'string' ? table.some(([key, val]) => key === msg || val.startsWith(`${msg} at `)) : null;
  return hashViz(
    input.ops.map(([a]) => a),
    table,
    k < 0 ? null : k,
    typeof msg === 'string' ? msg : null,
    found,
  );
}

export const loggerRateLimiter = problem<In, boolean[]>({
  id: 'logger-rate-limiter',
  title: 'Logger Rate Limiter',
  source: restCredit(280, 'Logger Rate Limiter', [
    tufPage('logger-rate-limiter', 'Logger Rate Limiter'),
    doocs(359, 'Logger Rate Limiter'),
    leetcode('logger-rate-limiter', 359, 'Logger Rate Limiter'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0280'],
  fields: [
    {
      name: 'ops',
      label: 'Calls',
      hint: `One call per line (or separated by ;): "timestamp message". Timestamps 0 to ${S(MAX_T)}, never going down; messages 1 to ${S(MAX_MSG)} lowercase letters. 1 to ${S(MAX_OPS)} calls.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} calls; timestamps 0–${S(MAX_T)} in non-decreasing order; messages of 1–${S(MAX_MSG)} lowercase letters. (The original allows 10⁴ calls, timestamps up to 10⁹ and messages of 30 characters.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const answers: boolean[] = [];
    ops.forEach(([t, msg], k) => {
      let blocked = false;
      for (let p = 0; p < k; p++) {
        const [tp, mp] = ops[p] ?? [0, ''];
        if (answers[p] === true && mp === msg && t - tp < 10) blocked = true;
      }
      answers.push(!blocked);
    });
    return answers;
  },
  format: (o) => o.map((b) => (b ? 'true' : 'false')).join(', '),
  pic(v, input) {
    const next = v['this.next'] instanceof Map ? (v['this.next'] as Map<string, number>) : new Map<string, number>();
    return draw(v, input, [...next].map(([m, at]) => [m, `allowed again from ${S(at)}`] as const));
  },
  brute: {
    name: 'Keep the whole print history and scan it',
    idea: 'The logger keeps a list of every (time, message) it printed. A new call scans the whole list for the same message printed less than 10 seconds ago. Correct, but the list never shrinks, so each call costs time proportional to everything printed so far.',
    watch: ['t', 'msg', 'time', 'm', 'this.printed', 'out'],
    pic(v, input) {
      const printed = Array.isArray(v['this.printed']) ? (v['this.printed'] as Array<[number, string]>) : [];
      return draw(v, input, printed.map(([time, m], k) => [`#${S(k + 1)}`, `${m} at ${S(time)}`] as const));
    },
    listing: `function solve({ ops }) {
  const logger = new Logger();
  const out = [];
  for (const [t, msg] of ops) {
    out.push(logger.shouldPrintMessage(t, msg));
  }
  return out;
}
class Logger {
  constructor() {
    this.printed = [];
  }
  shouldPrintMessage(t, msg) {
    for (const [time, m] of this.printed) {
      if (m === msg && t - time < 10) {
        return false;
      }
    }
    this.printed.push([t, msg]);
    return true;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the Logger object, logger.', 'Every call must reach the same object, which remembers what it printed.', 'new runs the constructor once, before any call.', 'A plain function with an outside list would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts the empty list out for the answers.', 'The judge checks one true/false answer per call.', 'Each pass of the loop pushes one answer.', 'Printing the answers one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
      N(4, 'Takes the next call: its timestamp t and message msg.', 'Calls must be handled in the order they arrive, which is time order.', 'Array destructuring splits each [t, msg] pair.', 'Indexing op[0] and op[1] works but reads worse.', 'Replaying a script of method calls.'),
      N(5, 'Asks the logger about this call and saves the answer.', 'The answer says whether the message may be printed now.', 'The method returns true or false, which push appends to out.', 'Keeping only the last answer would lose the earlier ones.', 'Running one method call per operation.'),
      N(7, 'Returns the answers, one per call.', 'All calls have been made in order.', 'out holds a boolean for each line of input.', 'Returning only how many were printed would drop which ones.', 'The end of a replayed sequence of calls.'),
      N(9, 'Declares the Logger class.', 'The problem asks for an object that remembers past prints between calls.', 'The class body holds only methods; the state is set in the constructor.', 'A closure holding the list would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a new Logger is created.', 'The logger must start with nothing printed.', 'It takes no arguments.', 'Lazily creating the list on the first call adds a check to every call.', 'Setting up an object\'s state once.'),
      N(11, 'Starts this.printed as an empty history.', 'Every printed message will be added here with its time.', 'A plain array of [time, message] pairs.', 'A map keyed by message would let a call skip the scan (the optimal version).', 'Keeping a full event history.'),
      N(13, 'Defines shouldPrintMessage(t, msg).', 'This is the one operation the judge calls.', 'It receives the call\'s timestamp and message and returns a boolean.', 'Splitting "check" and "record" into two methods would let callers forget one.', 'A query that also updates state.'),
      N(14, 'Takes the next printed entry: its time and message m.', 'Any earlier print of the same message may still block this one.', 'for…of walks the history from oldest to newest.', 'Walking from newest backwards could stop sooner, but still costs O(n) at worst.', 'Scanning a history for a conflict.'),
      N(15, 'Checks whether this entry is the same message printed less than 10 seconds ago.', 'Such a print blocks the message until 10 seconds have passed.', 'Both tests must hold; && stops at the first false one.', 'Using <= 10 would block a message at exactly 10 seconds, which is allowed.', 'A time-window conflict test.'),
      N(16, 'Refuses the message.', 'It was printed too recently.', 'Returns false at once; the history is left unchanged.', 'Recording the refused call would wrongly push the window later.', 'Early exit once a conflict is found.'),
      N(19, 'Records this print in the history.', 'Later calls must see that msg was printed at time t.', 'push appends [t, msg] to the end.', 'Only printed calls are recorded; refused ones never reach this line.', 'Logging an accepted event.'),
      N(20, 'Allows the message.', 'No recent print of it was found.', 'Returns true to the caller.', 'Returning the time it may print again would answer a different question.', 'The accepting end of a rate check.'),
    ],
    complexity: { time: 'O(n) per call', space: 'O(n)', reason: 'Each call may scan every earlier printed entry, and the history keeps every print, so n calls make up to n entries.' },
  },
  optimal: {
    name: 'Map each message to the time it may print again',
    idea: 'Keep a hash map from message to the earliest timestamp at which it may print again. A call looks up its message in O(1): if the time has not arrived, refuse; otherwise accept and set the next allowed time to t + 10.',
    watch: ['t', 'msg', 'this.next', 'out'],
    listing: `function solve({ ops }) {
  const logger = new Logger();
  const out = [];
  for (const [t, msg] of ops) {
    out.push(logger.shouldPrintMessage(t, msg));
  }
  return out;
}
class Logger {
  constructor() {
    this.next = new Map();
  }
  shouldPrintMessage(t, msg) {
    if (t < (this.next.get(msg) ?? 0)) {
      return false;
    }
    this.next.set(msg, t + 10);
    return true;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the Logger object, logger.', 'Every call must reach the same object, which remembers each message\'s window.', 'new runs the constructor once, before any call.', 'A plain map in solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts the empty list out for the answers.', 'The judge checks one true/false answer per call.', 'Each pass of the loop pushes one answer.', 'Printing the answers one by one would leave nothing to compare.', 'Collecting the answers of a sequence of calls.'),
      N(4, 'Takes the next call: its timestamp t and message msg.', 'Calls must be handled in the order they arrive, which is time order.', 'Array destructuring splits each [t, msg] pair.', 'Indexing op[0] and op[1] works but reads worse.', 'Replaying a script of method calls.'),
      N(5, 'Asks the logger about this call and saves the answer.', 'The answer says whether the message may be printed now.', 'The method returns true or false, which push appends to out.', 'Keeping only the last answer would lose the earlier ones.', 'Running one method call per operation.'),
      N(7, 'Returns the answers, one per call.', 'All calls have been made in order.', 'out holds a boolean for each line of input.', 'Returning only how many were printed would drop which ones.', 'The end of a replayed sequence of calls.'),
      N(9, 'Declares the Logger class.', 'The problem asks for an object that remembers past prints between calls.', 'The class body holds only methods; the map is set in the constructor.', 'A closure holding the map would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(10, 'Runs when a new Logger is created.', 'The logger must start with no message blocked.', 'It takes no arguments.', 'Lazily creating the map on the first call adds a check to every call.', 'Setting up an object\'s state once.'),
      N(11, 'Starts this.next as an empty map from message to next allowed time.', 'Only the latest print of each message matters, so one number per message is enough.', 'A Map keyed by the message text.', 'Storing the last print time instead works too, with t - last < 10 as the test.', 'Keeping the latest state per key in a hash map.'),
      N(13, 'Defines shouldPrintMessage(t, msg).', 'This is the one operation the judge calls.', 'It receives the call\'s timestamp and message and returns a boolean.', 'Splitting "check" and "record" into two methods would let callers forget one.', 'A query that also updates state.'),
      N(14, 'Checks whether t is still before the message\'s next allowed time.', 'Inside the 10-second window the message must be refused.', 'get returns the stored time; ?? 0 lets a never-seen message pass, since t is at least 0.', 'Checking has(msg) first is clearer to some readers but costs a second lookup.', 'An O(1) rate check with a hash map.'),
      N(15, 'Refuses the message.', 'It was printed less than 10 seconds ago.', 'Returns false; the map is not touched.', 'Updating the time here would let refused calls stretch the window.', 'Early exit from a rate check.'),
      N(17, 'Sets the message\'s next allowed time to t + 10.', 'This print starts a fresh 10-second window.', 'set overwrites any older time for msg.', 'Deleting old entries now and then would bound memory when messages never repeat.', 'Updating the latest state of a key.'),
      N(18, 'Allows the message.', 'Its window had passed, or it was never printed.', 'Returns true to the caller.', 'Returning the next allowed time would answer a different question.', 'The accepting end of a rate check.'),
    ],
    complexity: { time: 'O(1) per call', space: 'O(m)', reason: 'Each call does one map lookup and at most one write, O(1) on average; the map holds one entry per distinct message, m in total.' },
  },
  teaching: {
    statement: 'Design a Logger that receives a stream of (timestamp, message) calls in time order. For each call it answers true if the message may be printed now, or false if the same message was printed less than 10 seconds earlier. Only printed calls count: a refused call does not restart the 10 seconds. Here the input is the list of calls and the output is the list of answers.',
    inputFormat: 'ops: lines of "timestamp message"; timestamps are whole seconds that never go down.',
    outputFormat: 'One true/false per call, in order, separated by commas.',
    intuition: 'Only the most recent print of each message can block a new call, so store one number per message: when it may print next. A hash map gives that number in O(1).',
    bruteForce: 'Keep every printed (time, message) and scan the whole history on each call: O(n) per call, O(n) memory.',
    optimal: 'A map from message to next allowed time: O(1) per call, O(m) memory for m distinct messages.',
    edgeCases: ['A first call at timestamp 0 is printed (the default next time 0 does not block it).', 'A repeat exactly 10 seconds later is allowed; 9 seconds later is refused.', 'A refused call must not move the window: 0 a, 5 a, 10 a gives true, false, true.', 'Two calls at the same second with the same message: the second is refused.'],
    mistakes: ['Updating the stored time on refused calls, which extends the block.', 'Using <= 10 instead of < 10 for "less than 10 seconds".', 'Never cleaning up old entries in a long-running system (worth mentioning as a follow-up).'],
    hints: ['Does an older print of a message ever matter once a newer print exists?', 'What single number per message answers "may it print now?"'],
    interview: 'Clarify the window boundary and whether refused calls count. Give the map solution, then discuss memory: messages that never repeat stay forever, so a queue of recent prints or periodic cleanup bounds memory, and concurrent callers need locking.',
  },
  examples: [
    { name: 'Classic stream', raw: { ops: '1 foo\n2 bar\n3 foo\n8 bar\n10 foo\n11 foo' }, why: 'foo at 3 and 10 are inside the window from 1; foo at 11 is exactly 10 later and prints.' },
    { name: 'Refused calls do not move the window', raw: { ops: '0 a\n5 a\n10 a' }, why: 'Timestamp 0 and a one-letter message; the refusal at 5 must not block the call at 10.' },
    { name: 'Same second, same message', raw: { ops: '4 log\n4 log\n4 foo' }, why: 'The second log at the same second is refused; a different message is not affected.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    let t = randInt(rand, 0, 5);
    const lines: string[] = [];
    for (let k = 0; k < n; k++) {
      t = Math.min(MAX_T, t + randInt(rand, 0, rand() < 0.3 ? 15 : 6));
      lines.push(`${S(t)} ${WORDS[randInt(rand, 0, WORDS.length - 1)] ?? 'a'}`);
    }
    return { ops: lines.join('\n') };
  },
});
