import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Add = ['addFront' | 'addBack', string, string, string, string, number, string];
type Plain = ['removeFront'] | ['removeBack'] | ['count'] | ['printForward'] | ['printReverse'];
type Call = Add | Plain;
type Out = Array<string | string[]>;

interface In {
  readonly calls: Call[];
}

const MAX_CALLS = 10;
const MAX_TOKEN = 12;
const MAX_SAL = 10_000_000;
const NAMES = ['addFront', 'addBack', 'removeFront', 'removeBack', 'count', 'printForward', 'printReverse'] as const;
const TOKEN = /^[A-Za-z0-9_]+$/;

const header = solveNote(
  'creates one EmployeeDLL, replays every call on it and returns what each call gave back',
  'calls, a list such as ["addBack", "501", "Ravi", "Ops", "Analyst", 42000, "900"] or ["removeFront"]',
  'solve stands in for the judge: it builds the register once and makes one method call per line.',
  'Any record list that is added to and trimmed from both ends: queues of jobs, recent-items lists, browser history.',
);

function parseCalls(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('calls', 'Enter at least one call, one per line (or separated by ;), such as "count" or "addBack 501 Ravi Ops Analyst 42000 900".');
  if (lines.length > MAX_CALLS) return err('calls', `${S(lines.length)} calls is over the limit of ${S(MAX_CALLS)}.`);
  const calls: Call[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Call ${S(k + 1)} ("${line}")`;
    const name = NAMES.find((m) => m.toLowerCase() === (p[0] ?? '').toLowerCase());
    if (name === undefined) return err('calls', `${at}: start with one of ${NAMES.join(', ')}.`);
    if (name === 'addFront' || name === 'addBack') {
      if (p.length !== 7) return err('calls', `${at}: write ${name} <ssn> <name> <department> <designation> <salary> <phone>.`);
      const fields = [p[1], p[2], p[3], p[4], p[6]];
      for (const f of fields) {
        if (f === undefined || !TOKEN.test(f) || f.length > MAX_TOKEN) return err('calls', `${at}: "${f ?? ''}" must be 1 to ${S(MAX_TOKEN)} letters, digits or underscores.`);
      }
      const sal = p[5] ?? '';
      if (!/^\d+$/.test(sal) || Number(sal) > MAX_SAL) return err('calls', `${at}: the salary must be a whole number from 0 to ${S(MAX_SAL)}.`);
      calls.push([name, p[1] ?? '', p[2] ?? '', p[3] ?? '', p[4] ?? '', Number(sal), p[6] ?? '']);
    } else {
      if (p.length !== 1) return err('calls', `${at}: ${name} takes nothing after it.`);
      calls.push([name] as Plain);
    }
  }
  return { ok: true, input: { calls } };
}

/** The register front to back: the brute's array of rows, or the optimal's chain read from head. */
function draw(v: Readonly<Record<string, unknown>>): Viz {
  const recs: string[] = [];
  if (Array.isArray(v['rows'])) {
    for (const r of v['rows']) recs.push(Array.isArray(r) ? r.map(String).join(',') : String(r));
  } else {
    const reg = v['reg'];
    let p: unknown = v['this.head'] !== undefined ? v['this.head'] : reg !== null && typeof reg === 'object' ? (reg as { head?: unknown }).head : null;
    while (p !== null && typeof p === 'object' && recs.length < 40) {
      const node = p as { rec?: unknown; next?: unknown };
      recs.push(Array.isArray(node.rec) ? node.rec.map(String).join(',') : '?');
      p = node.next;
    }
  }
  const table = recs.map((r, k) => [`#${S(k)}${k === 0 ? ' front' : ''}${k === recs.length - 1 ? ' back' : ''}`, r] as const);
  const empty: Array<readonly [string, string]> = [['(empty)', 'no records']];
  return hashViz([], table.length === 0 ? empty : table, null, null);
}

export const employeeRegister = problem<In, Out>({
  id: 'employee-register',
  title: 'Employee Register',
  source: restCredit(1465, 'Employee Register', [tufPage('employee-register', 'Employee Register')]),
  family: 'linked-list',
  catalogueIds: ['t1465'],
  fields: [
    {
      name: 'calls',
      label: 'Calls',
      hint: `One per line (or separated by ;): "addFront|addBack <ssn> <name> <department> <designation> <salary> <phone>", "removeFront", "removeBack", "count", "printForward", "printReverse". Text fields: 1 to ${S(MAX_TOKEN)} letters, digits or underscores; salary 0 to ${S(MAX_SAL)}. 1 to ${S(MAX_CALLS)} calls.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_CALLS)} calls; text fields up to ${S(MAX_TOKEN)} characters; salary 0–${S(MAX_SAL)}. (The original allows 10^5 calls and fields up to 50 characters.)`,
  parse: (raw) => parseCalls(raw['calls']),
  oracle({ calls }) {
    const slots = new Map<number, Array<string | number>>();
    let lo = 0;
    let hi = 0;
    const out: Out = [];
    const show = (from: number, to: number, step: number): string[] => {
      const res: string[] = [];
      for (let k = from; k !== to; k += step) res.push((slots.get(k) ?? []).join(','));
      return res.length === 0 ? ['EMPTY'] : res;
    };
    for (const c of calls) {
      if (c[0] === 'addFront') {
        lo--;
        slots.set(lo, c.slice(1));
        out.push('null');
      } else if (c[0] === 'addBack') {
        slots.set(hi, c.slice(1));
        hi++;
        out.push('null');
      } else if (c[0] === 'removeFront') {
        if (lo === hi) out.push('UNDERFLOW');
        else {
          out.push(String(slots.get(lo)?.[0]));
          slots.delete(lo);
          lo++;
        }
      } else if (c[0] === 'removeBack') {
        if (lo === hi) out.push('UNDERFLOW');
        else {
          hi--;
          out.push(String(slots.get(hi)?.[0]));
          slots.delete(hi);
        }
      } else if (c[0] === 'count') out.push(String(hi - lo));
      else if (c[0] === 'printForward') out.push(show(lo, hi, 1));
      else out.push(show(hi - 1, lo - 1, -1));
    }
    return out;
  },
  format: (o) => o.map((r) => (Array.isArray(r) ? `[${r.join(' ; ')}]` : r)).join('\n'),
  pic: draw,
  brute: {
    name: 'A plain array of rows',
    idea: 'Keep the records in an ordinary array. Adding or removing at the back is cheap, but adding or removing at the front (unshift and shift) moves every other record one place, so the front operations cost O(n) instead of the O(1) the problem demands.',
    watch: ['rows', 'out', 'c'],
    listing: `function solve({ calls }) {
  const rows = [];
  const out = [];
  for (const c of calls) {
    if (c[0] === 'addFront') {
      rows.unshift(c.slice(1));
      out.push('null');
    } else if (c[0] === 'addBack') {
      rows.push(c.slice(1));
      out.push('null');
    } else if (c[0] === 'removeFront') {
      out.push(rows.length === 0 ? 'UNDERFLOW' : rows.shift()[0]);
    } else if (c[0] === 'removeBack') {
      out.push(rows.length === 0 ? 'UNDERFLOW' : rows.pop()[0]);
    } else if (c[0] === 'count') {
      out.push(String(rows.length));
    } else if (c[0] === 'printForward') {
      out.push(rows.length === 0 ? ['EMPTY'] : rows.map((r) => r.join(',')));
    } else {
      out.push(rows.length === 0 ? ['EMPTY'] : rows.map((r) => r.join(',')).reverse());
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates rows, the records from front to back.', 'Every call reads or changes this one sequence.', 'Each record is an array of its six fields.', 'A doubly linked list is what the problem asks for; an array is the obvious first try.', 'Storing an ordered collection.'),
      N(3, 'Creates out, one result per call.', 'Void calls still produce "null" in the expected results.', 'An array that grows by one push per call.', 'Printing as we go would mix output with work.', 'Collecting results of a call sequence.'),
      N(4, 'Takes the next call.', 'Calls must run in the given order.', 'for...of walks the list once.', 'An index loop reads the same calls.', 'Replaying a call sequence.'),
      N(5, 'Checks for addFront.', 'Each call name has its own handling.', 'Compares the call name with addFront.', 'A table of handlers keyed by name would replace the chain.', 'Dispatching on a command tag.'),
      N(6, 'Puts the new record at the front of the array.', 'The newest addFront record must come first.', 'unshift inserts at index 0, shifting every other record right.', 'That shift is O(n); a linked list relinks two pointers instead.', 'Adding to the front of an array.'),
      N(7, 'Records "null" for this void call.', 'addFront returns nothing, shown as null in the results.', 'Pushes the text null.', 'Pushing the JavaScript null would print differently.', 'Reporting a void call.'),
      N(8, 'Takes the branch for addBack.', 'Adding at the back has its own handling.', 'Compares the call name with addBack.', 'A handler table would replace the chain.', 'Dispatching on a command tag.'),
      N(9, 'Appends the new record at the back.', 'The newest addBack record must come last.', 'push adds at the end in O(1) amortised time.', 'Nothing faster exists for an append.', 'Appending to an array.'),
      N(10, 'Records "null" for this void call.', 'addBack returns nothing.', 'Pushes the text null.', 'Pushing the JavaScript null would print differently.', 'Reporting a void call.'),
      N(11, 'Takes the branch for removeFront.', 'Removing from the front has its own handling.', 'Compares the call name with removeFront.', 'A handler table would replace the chain.', 'Dispatching on a command tag.'),
      N(12, 'Removes the first record and reports its SSN, or UNDERFLOW when empty.', 'The caller learns whose record left; an empty register cannot give one.', 'shift removes index 0 and moves every other record left; [0] is the SSN.', 'That shift is O(n); a linked list just moves head.', 'Removing from the front of an array.'),
      N(13, 'Takes the branch for removeBack.', 'Removing from the back has its own handling.', 'Compares the call name with removeBack.', 'A handler table would replace the chain.', 'Dispatching on a command tag.'),
      N(14, 'Removes the last record and reports its SSN, or UNDERFLOW when empty.', 'Same rule as removeFront, at the other end.', 'pop removes the last item in O(1); [0] is its SSN.', 'Checking the length first avoids reading [0] of undefined.', 'Removing from the back of an array.'),
      N(15, 'Takes the branch for count.', 'count reports the size.', 'Compares the call name with count.', 'A handler table would replace the chain.', 'Dispatching on a command tag.'),
      N(16, 'Reports the number of records as text.', 'Results are compared as strings, so 2 is shown as "2".', 'String of the array length, O(1).', 'Counting by a loop would cost O(n).', 'Reporting a size.'),
      N(17, 'Takes the branch for printForward.', 'printForward lists every record front to back.', 'Compares the call name with printForward.', 'A handler table would replace the chain.', 'Dispatching on a command tag.'),
      N(18, 'Lists every record front to back as comma-joined text, or ["EMPTY"].', 'Each record prints as SSN,name,department,designation,salary,phone.', 'map with join(\',\') builds one line per record.', 'Building strings by hand risks stray spaces.', 'Formatting records for output.'),
      N(20, 'Lists every record back to front, or ["EMPTY"].', 'printReverse is printForward in the opposite order.', 'map then reverse the list of lines.', 'Walking the array from the end avoids the extra reverse.', 'Formatting records for output.'),
      N(23, 'Returns the result of every call.', 'Each position matches the call at the same position.', 'out holds a string or a list of lines per call.', 'Returning only the prints would lose the SSNs and counts.', 'Answering a call sequence.'),
    ],
    complexity: { time: 'O(n) per front call', space: 'O(n)', reason: 'unshift and shift move every one of the n records; back operations and count are O(1); the array holds the records.' },
  },
  optimal: {
    name: 'Doubly linked list with head, tail and size',
    idea: 'Each record lives in a node that points both to the next and to the previous node. With pointers to the first node (head) and the last (tail), adding or removing at either end only rewires two or three pointers, so it is O(1). A stored size makes count O(1) too, and the prev pointers let printReverse walk backwards.',
    watch: ['reg', 'out', 'c', 'this.head', 'this.tail', 'this.size', 'node', 'gone', 'lines'],
    listing: `function solve({ calls }) {
  const reg = new EmployeeDLL();
  const out = [];
  for (const c of calls) {
    if (c[0] === 'addFront') {
      reg.addFront(c[1], c[2], c[3], c[4], c[5], c[6]);
      out.push('null');
    } else if (c[0] === 'addBack') {
      reg.addBack(c[1], c[2], c[3], c[4], c[5], c[6]);
      out.push('null');
    } else if (c[0] === 'removeFront') {
      out.push(reg.removeFront());
    } else if (c[0] === 'removeBack') {
      out.push(reg.removeBack());
    } else if (c[0] === 'count') {
      out.push(String(reg.count()));
    } else if (c[0] === 'printForward') {
      out.push(reg.printForward());
    } else {
      out.push(reg.printReverse());
    }
  }
  return out;
}
class EmployeeDLL {
  constructor() {
    this.head = null;
    this.tail = null;
    this.size = 0;
  }
  addFront(ssn, name, dept, desig, sal, phone) {
    const node = { rec: [ssn, name, dept, desig, sal, phone], prev: null, next: this.head };
    if (this.head === null) {
      this.tail = node;
    } else {
      this.head.prev = node;
    }
    this.head = node;
    this.size++;
  }
  addBack(ssn, name, dept, desig, sal, phone) {
    const node = { rec: [ssn, name, dept, desig, sal, phone], prev: this.tail, next: null };
    if (this.tail === null) {
      this.head = node;
    } else {
      this.tail.next = node;
    }
    this.tail = node;
    this.size++;
  }
  removeFront() {
    if (this.head === null) return 'UNDERFLOW';
    const gone = this.head;
    this.head = gone.next;
    if (this.head === null) {
      this.tail = null;
    } else {
      this.head.prev = null;
    }
    this.size--;
    return gone.rec[0];
  }
  removeBack() {
    if (this.tail === null) return 'UNDERFLOW';
    const gone = this.tail;
    this.tail = gone.prev;
    if (this.tail === null) {
      this.head = null;
    } else {
      this.tail.next = null;
    }
    this.size--;
    return gone.rec[0];
  }
  count() {
    return this.size;
  }
  printForward() {
    const lines = [];
    for (let node = this.head; node !== null; node = node.next) {
      lines.push(node.rec.join(','));
    }
    return lines.length === 0 ? ['EMPTY'] : lines;
  }
  printReverse() {
    const lines = [];
    for (let node = this.tail; node !== null; node = node.prev) {
      lines.push(node.rec.join(','));
    }
    return lines.length === 0 ? ['EMPTY'] : lines;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the register, an empty EmployeeDLL called reg.', 'Every call acts on this one object.', 'new runs the constructor below.', 'Global head and tail variables would work but are easy to mix up.', 'Driving a designed class from a script.'),
      N(3, 'Creates out, one result per call.', 'Void calls still show "null" in the results.', 'An array that grows by one push per call.', 'Printing directly would mix output with logic.', 'Collecting results of a call sequence.'),
      N(4, 'Takes the next call.', 'Calls run in the given order.', 'for...of walks the list once.', 'An index loop reads the same calls.', 'Replaying a call sequence.'),
      N(5, 'Checks for addFront.', 'Each call name maps to one method.', 'Compares the call name with addFront.', 'A lookup table from name to method is the other option.', 'Dispatching on a command tag.'),
      N(6, 'Calls addFront with the six record fields.', 'The class does the linking; the driver only passes fields.', 'c[1] to c[6] are SSN, name, department, designation, salary and phone.', 'Passing the whole array would hide the method\'s real signature.', 'Calling a method per command.'),
      N(7, 'Records "null" for the void call.', 'addFront returns nothing, which the results show as null.', 'Pushes the text null.', 'Pushing the method\'s undefined would print differently.', 'Reporting a void call.'),
      N(8, 'Takes the branch for addBack.', 'Adding at the back has its own method.', 'Compares the call name with addBack.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(9, 'Calls addBack with the six record fields.', 'The class links the node in at the tail.', 'Same field order as addFront.', 'Passing an object of fields is equally valid in JavaScript.', 'Calling a method per command.'),
      N(10, 'Records "null" for the void call.', 'addBack returns nothing.', 'Pushes the text null.', 'Pushing undefined would print differently.', 'Reporting a void call.'),
      N(11, 'Takes the branch for removeFront.', 'Removing from the front has its own method.', 'Compares the call name with removeFront.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(12, 'Calls removeFront and keeps the SSN or UNDERFLOW it returns.', 'The result tells whose record left the front.', 'Pushes the returned string.', 'Returning the whole record would expose more than asked.', 'Calling a method per command.'),
      N(13, 'Takes the branch for removeBack.', 'Removing from the back has its own method.', 'Compares the call name with removeBack.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(14, 'Calls removeBack and keeps the SSN or UNDERFLOW it returns.', 'The result tells whose record left the back.', 'Pushes the returned string.', 'Returning the record would expose more than asked.', 'Calling a method per command.'),
      N(15, 'Takes the branch for count.', 'count reports how many records there are.', 'Compares the call name with count.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(16, 'Calls count and records the number as text.', 'Results are compared as strings, so 3 shows as "3".', 'String converts the returned size.', 'Returning a string from count itself would mix formatting into the class.', 'Calling a method per command.'),
      N(17, 'Takes the branch for printForward.', 'printForward lists records front to back.', 'Compares the call name with printForward.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(18, 'Calls printForward and keeps its list of lines.', 'Each line is one record in the required comma format.', 'Pushes the returned array.', 'Joining the lines here would lose the one-line-per-record shape.', 'Calling a method per command.'),
      N(20, 'Calls printReverse and keeps its list of lines.', 'The only call left is printReverse.', 'Pushes the returned array.', 'Reversing printForward\'s output would not exercise the prev links.', 'Calling a method per command.'),
      N(23, 'Returns the result of every call.', 'Positions match the calls.', 'out holds a string or a list of lines per call.', 'Returning only the prints would lose SSNs and counts.', 'Answering a call sequence.'),
      N(25, 'Declares the EmployeeDLL class.', 'The two end pointers and the size belong together.', 'Methods only; fields are set in the constructor.', 'Separate variables would work but scatter the state.', 'Designing a data structure as a class.'),
      N(26, 'The constructor runs once, when the register is created.', 'It sets up an empty list.', 'Sets head, tail and size below.', 'Lazy setup would add checks to every method.', 'Initialising an object.'),
      N(27, 'Sets head to null: there is no first node yet.', 'Front operations and forward walks start at head.', 'null means the list is empty.', 'A dummy sentinel node would remove the empty checks.', 'Representing an empty linked list.'),
      N(28, 'Sets tail to null: there is no last node yet.', 'Back operations and backward walks start at tail.', 'Keeping tail is what makes addBack O(1).', 'Walking to the end each time would cost O(n).', 'Keeping a tail pointer.'),
      N(29, 'Sets the stored size to 0.', 'count must answer in O(1), so the size is stored.', 'size changes by one with each add or remove.', 'Counting nodes on demand would cost O(n).', 'Caching a size beside the data.'),
      N(31, 'Declares addFront: a new record at the front.', 'The register must add at either end in O(1).', 'Takes the six fields of the record.', 'A Record class for the fields would also be fine.', 'A public method of a designed class.'),
      N(32, 'Makes the new node: its record, no previous node, and the old head as next.', 'It will sit before the current first node.', 'One object literal with rec, prev and next.', 'Setting next later would need one more line.', 'Creating a doubly linked node.'),
      N(33, 'Checks whether the list was empty.', 'An empty list has no old head to link back.', 'Compares head with null.', 'A sentinel node would remove this branch.', 'The empty-list special case.'),
      N(34, 'Makes the new node the tail as well.', 'In a one-node list the first node is also the last.', 'tail points at the new node.', 'Forgetting this leaves tail null with a non-empty list.', 'The empty-list special case.'),
      N(36, 'Links the old head back to the new node.', 'Backward walks must reach the new first node.', 'The old head\'s prev becomes the new node.', 'Skipping it breaks printReverse and removeBack.', 'Keeping both directions consistent.'),
      N(38, 'Makes the new node the head.', 'It is now the first record.', 'head points at the new node.', 'Doing this before the checks above would lose the old head.', 'Inserting at the front of a linked list.'),
      N(39, 'Adds one to the size.', 'There is one more record.', 'size grows by one.', 'Recounting would cost O(n).', 'Keeping a cached size in step.'),
      N(41, 'Declares addBack: a new record at the back.', 'Adding at the back must also be O(1).', 'Takes the six fields of the record.', 'Sharing code with addFront would need a direction flag.', 'A public method of a designed class.'),
      N(42, 'Makes the new node: its record, the old tail as prev, and no next.', 'It will sit after the current last node.', 'One object literal with rec, prev and next.', 'Setting prev later would need one more line.', 'Creating a doubly linked node.'),
      N(43, 'Checks whether the list was empty.', 'An empty list has no old tail to link forward.', 'Compares tail with null.', 'A sentinel node would remove this branch.', 'The empty-list special case.'),
      N(44, 'Makes the new node the head as well.', 'In a one-node list the last node is also the first.', 'head points at the new node.', 'Forgetting this leaves head null with a non-empty list.', 'The empty-list special case.'),
      N(46, 'Links the old tail forward to the new node.', 'Forward walks must reach the new last node.', 'The old tail\'s next becomes the new node.', 'Skipping it breaks printForward and removeFront.', 'Keeping both directions consistent.'),
      N(48, 'Makes the new node the tail.', 'It is now the last record.', 'tail points at the new node.', 'Without tail, finding the end would cost O(n).', 'Appending to a linked list.'),
      N(49, 'Adds one to the size.', 'There is one more record.', 'size grows by one.', 'Recounting would cost O(n).', 'Keeping a cached size in step.'),
      N(51, 'Declares removeFront: take the first record off.', 'It must run in O(1).', 'Returns the removed SSN or UNDERFLOW.', 'Returning the whole record would expose more than asked.', 'A public method of a designed class.'),
      N(52, 'Reports UNDERFLOW when there is nothing to remove.', 'An empty register has no first record.', 'Returns at once when head is null.', 'Throwing an error would stop the whole replay.', 'Guarding an empty structure.'),
      N(53, 'Keeps a reference to the first node, gone.', 'Its SSN is returned after it is unlinked.', 'gone points at the current head.', 'Reading the SSN first into a variable works too.', 'Reading before unlinking.'),
      N(54, 'Moves head to the second node.', 'The second record becomes the first.', 'head becomes gone.next (null if gone was alone).', 'Without the saved gone, the old head would be lost before reading it.', 'Deleting from the front of a linked list.'),
      N(55, 'Checks whether the list is now empty.', 'If so, tail still points at the removed node.', 'Compares the new head with null.', 'Checking size === 0 after the decrement works equally.', 'The empty-list special case.'),
      N(56, 'Clears tail, since the list is empty.', 'A stale tail would let removeBack return a removed record.', 'tail becomes null.', 'Forgetting this is the most common doubly-linked-list bug.', 'Keeping both ends consistent.'),
      N(58, 'Clears the new head\'s link back to the removed node.', 'The first node must have no previous node.', 'head.prev becomes null.', 'Leaving it would let printReverse reach the removed record.', 'Keeping both directions consistent.'),
      N(60, 'Takes one off the size.', 'There is one record fewer.', 'size shrinks by one.', 'Recounting would cost O(n).', 'Keeping a cached size in step.'),
      N(61, 'Returns the removed record\'s SSN.', 'The caller learns whose record left.', 'rec[0] is the SSN field.', 'Returning the full line would not match the expected results.', 'Returning what was removed.'),
      N(63, 'Declares removeBack: take the last record off.', 'It must run in O(1), which needs the prev pointers.', 'Returns the removed SSN or UNDERFLOW.', 'A singly linked list would need O(n) to find the new tail.', 'A public method of a designed class.'),
      N(64, 'Reports UNDERFLOW when there is nothing to remove.', 'An empty register has no last record.', 'Returns at once when tail is null.', 'Throwing would stop the replay.', 'Guarding an empty structure.'),
      N(65, 'Keeps a reference to the last node, gone.', 'Its SSN is returned after it is unlinked.', 'gone points at the current tail.', 'Reading the SSN first works too.', 'Reading before unlinking.'),
      N(66, 'Moves tail to the node before it.', 'The second-to-last record becomes the last.', 'tail becomes gone.prev (null if gone was alone).', 'This one step is why the list is doubly linked.', 'Deleting from the back of a linked list.'),
      N(67, 'Checks whether the list is now empty.', 'If so, head still points at the removed node.', 'Compares the new tail with null.', 'Checking the size works equally.', 'The empty-list special case.'),
      N(68, 'Clears head, since the list is empty.', 'A stale head would let removeFront return a removed record.', 'head becomes null.', 'Forgetting this mirrors the removeFront bug.', 'Keeping both ends consistent.'),
      N(70, 'Clears the new tail\'s link forward to the removed node.', 'The last node must have no next node.', 'tail.next becomes null.', 'Leaving it would let printForward reach the removed record.', 'Keeping both directions consistent.'),
      N(72, 'Takes one off the size.', 'There is one record fewer.', 'size shrinks by one.', 'Recounting would cost O(n).', 'Keeping a cached size in step.'),
      N(73, 'Returns the removed record\'s SSN.', 'The caller learns whose record left.', 'rec[0] is the SSN field.', 'Returning the full line would not match the expected results.', 'Returning what was removed.'),
      N(75, 'Declares count: how many records there are.', 'It must answer in O(1).', 'Reads the stored size.', 'Walking the list would be O(n).', 'A public method of a designed class.'),
      N(76, 'Returns the stored size.', 'size is kept in step by every add and remove.', 'One read of the size field.', 'Recounting nodes gives the same number slowly.', 'Reading a cached size.'),
      N(78, 'Declares printForward: every record from front to back.', 'It may take O(n), one step per record.', 'Walks from head along next.', 'Keeping a parallel array would double the bookkeeping.', 'A public method of a designed class.'),
      N(79, 'Starts lines, one text line per record.', 'The result is a list of formatted records.', 'An empty array, filled by the walk.', 'Building one big string would lose the line structure.', 'Collecting values from a walk.'),
      N(80, 'Walks node by node from head until the end.', 'Every record appears once, front first.', 'node moves to node.next after each pass.', 'A while loop with a separate pointer is the same walk.', 'Traversing a linked list forwards.'),
      N(81, 'Adds this record as SSN,name,department,designation,salary,phone.', 'That is the required line format, no spaces.', 'join(\',\') turns the salary number into text too.', 'Template strings would spell out all six fields.', 'Formatting a record.'),
      N(83, 'Returns the lines, or ["EMPTY"] for an empty register.', 'An empty register prints a single EMPTY line.', 'Checks whether the walk found anything.', 'Checking size === 0 first would skip the walk.', 'Handling the empty case in output.'),
      N(85, 'Declares printReverse: every record from back to front.', 'It uses the prev pointers, so it needs no extra memory.', 'Walks from tail along prev.', 'Reversing the forward list costs an extra pass and array.', 'A public method of a designed class.'),
      N(86, 'Starts lines, one text line per record.', 'The result is a list of formatted records.', 'An empty array, filled by the walk.', 'Building one big string would lose the line structure.', 'Collecting values from a walk.'),
      N(87, 'Walks node by node from tail back to the start.', 'Every record appears once, back first.', 'node moves to node.prev after each pass.', 'A singly linked list could not walk backwards like this.', 'Traversing a linked list backwards.'),
      N(88, 'Adds this record in the comma format.', 'Same format as printForward.', 'join(\',\') joins the six fields.', 'A shared format helper would avoid repeating the join.', 'Formatting a record.'),
      N(90, 'Returns the lines, or ["EMPTY"] for an empty register.', 'An empty register prints a single EMPTY line.', 'Checks whether the walk found anything.', 'Checking size === 0 first would skip the walk.', 'Handling the empty case in output.'),
    ],
    complexity: { time: 'O(1) per add, remove and count; O(n) per print', space: 'O(n)', reason: 'Each end operation rewires at most three pointers and updates the stored size; a print visits each of the n nodes once; the nodes hold the records.' },
  },
  teaching: {
    statement: 'Build an employee register as a doubly linked list. Each record has an SSN, a name, a department, a designation, a salary (a whole number) and a phone. addFront and addBack add a record at the front or back and return nothing (shown as null). removeFront and removeBack take a record off that end and return its SSN, or UNDERFLOW if the register is empty. count returns how many records there are. printForward and printReverse return one line per record, SSN,name,department,designation,salary,phone with no spaces, front to back or back to front; an empty register prints the single line EMPTY. Adds, removes and count must take O(1) time; the prints O(n).',
    inputFormat: 'calls: one per line: "addFront|addBack ssn name department designation salary phone", or removeFront, removeBack, count, printForward, printReverse.',
    outputFormat: 'One result per line: null for adds, an SSN or UNDERFLOW for removes, the count, or a bracketed list of record lines separated by " ; ".',
    intuition: 'O(1) work at both ends means never shifting records. A node that knows both its neighbours, plus pointers to the first and last node, lets each end be changed by rewiring a couple of links; a stored size answers count without walking.',
    bruteForce: 'An array with unshift and shift: correct, but every front operation moves all n records, O(n).',
    optimal: 'A doubly linked list with head, tail and size: O(1) per add, remove and count; O(n) per print.',
    edgeCases: ['Removing from an empty register returns UNDERFLOW, at either end.', 'Removing the only record must clear both head and tail.', 'Printing an empty register returns ["EMPTY"], not an empty list.', 'A salary of 0 is valid and prints as 0.', 'count is 0 at the start.'],
    mistakes: ['Clearing head but not tail (or the other way round) when the last record is removed.', 'Forgetting to set the new head\'s prev (or new tail\'s next) to null, so prints reach removed records.', 'Walking the list for count, which breaks the O(1) requirement.', 'Using a singly linked list, which makes removeBack O(n).'],
    hints: ['Which pointer would removeBack need to find the new last node instantly?', 'What must change when the list goes from one record to none, or from none to one?', 'How can count be O(1) without walking the list?'],
    interview: 'Draw the four end cases (add to empty, add to non-empty, remove the only node, remove one of many) before coding. Mention sentinel head and tail nodes as the way to remove the null checks, and say which operations are O(1) and why.',
  },
  examples: [
    { name: 'Both ends, both directions', raw: { calls: 'count\naddBack 501 Ravi Ops Analyst 42000 9000011111\naddFront 502 Meena Sales Lead 58000 9000022222\naddBack 503 Arun HR Clerk 0 9000033333\ncount\nprintForward\nprintReverse\nremoveBack\nremoveFront\ncount' }, why: 'The register becomes 502, 501, 503; printReverse walks the prev links; removing from both ends leaves only 501.' },
    { name: 'Empty register', raw: { calls: 'removeFront\nremoveBack\nprintForward\nprintReverse\naddFront 7 Zoe Eng Intern 0 123\nremoveBack\nprintReverse\ncount' }, why: 'Removes and prints on an empty register give UNDERFLOW and EMPTY; removing the only record from the back clears both ends.' },
    { name: 'Draining from the front', raw: { calls: 'addBack 11 Kim Fin Mgr 70000 555\naddBack 12 Lee Fin Exec 30000 556\nremoveFront\nremoveFront\naddFront 13 Max Ops Temp 100 557\nprintForward' }, why: 'The first removeFront leaves a new head whose prev must be cleared; the second empties the list, then addFront starts it again.' },
  ],
  generate(rand) {
    const people = ['Asha', 'Bilal', 'Chen', 'Divya', 'Emil', 'Farah', 'Gopal', 'Hana'];
    const depts = ['Ops', 'Sales', 'HR', 'Fin', 'Eng'];
    const roles = ['Lead', 'Analyst', 'Clerk', 'Intern', 'Mgr'];
    const count = randInt(rand, 1, rand() < 0.3 ? 4 : MAX_CALLS);
    let ssn = randInt(rand, 100, 900);
    const lines = Array.from({ length: count }, (): string => {
      const r = rand();
      if (r < 0.45) {
        ssn += 1;
        const who = people[randInt(rand, 0, people.length - 1)] ?? 'Asha';
        const dept = depts[randInt(rand, 0, depts.length - 1)] ?? 'Ops';
        const role = roles[randInt(rand, 0, roles.length - 1)] ?? 'Lead';
        const sal = rand() < 0.15 ? 0 : randInt(rand, 1000, 99000);
        return `${rand() < 0.5 ? 'addFront' : 'addBack'} ${S(ssn)} ${who} ${dept} ${role} ${S(sal)} ${S(randInt(rand, 100, 999999))}`;
      }
      const name = NAMES[randInt(rand, 2, NAMES.length - 1)] ?? 'count';
      return name;
    });
    return { calls: lines.join('\n') };
  },
});
