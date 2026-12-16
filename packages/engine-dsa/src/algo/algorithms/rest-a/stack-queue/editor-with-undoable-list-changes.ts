import type { Parsed, Viz } from '../../../types.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Op = ['INSERT', number, number] | ['DELETE', number] | ['UNDO'] | ['PRINT'];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_I = 20;
const MAX_X = 99;

const header = solveNote(
  'creates one UndoLinkedList, replays every operation on it and returns what each call gave back',
  'ops, a list such as ["INSERT", 0, 7], ["DELETE", 1], ["UNDO"] or ["PRINT"]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Editors and forms with an undo button: every change remembers how to reverse itself.',
);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;): "INSERT i x", "DELETE i", "UNDO" or "PRINT".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const isInt = (s: string | undefined, lim: number): boolean => s !== undefined && /^-?\d+$/.test(s) && Math.abs(Number(s)) <= lim;
  const ops: Op[] = [];
  for (const [k, line] of lines.entries()) {
    const p = line.split(/[\s,]+/).filter((x) => x.length > 0);
    const cmd = (p[0] ?? '').toUpperCase();
    const at = `Operation ${S(k + 1)} ("${line}")`;
    if (cmd === 'INSERT') {
      if (p.length !== 3) return err('ops', `${at}: write INSERT <index> <value>.`);
      if (!isInt(p[1], MAX_I)) return err('ops', `${at}: the index must be a whole number from -${S(MAX_I)} to ${S(MAX_I)}.`);
      if (!isInt(p[2], MAX_X)) return err('ops', `${at}: the value must be a whole number from -${S(MAX_X)} to ${S(MAX_X)}.`);
      ops.push(['INSERT', Number(p[1]), Number(p[2])]);
    } else if (cmd === 'DELETE') {
      if (p.length !== 2) return err('ops', `${at}: write DELETE <index>.`);
      if (!isInt(p[1], MAX_I)) return err('ops', `${at}: the index must be a whole number from -${S(MAX_I)} to ${S(MAX_I)}.`);
      ops.push(['DELETE', Number(p[1])]);
    } else if (cmd === 'UNDO' || cmd === 'PRINT') {
      if (p.length !== 1) return err('ops', `${at}: ${cmd} takes nothing after it.`);
      ops.push(cmd === 'UNDO' ? ['UNDO'] : ['PRINT']);
    } else {
      return err('ops', `${at}: start with INSERT, DELETE, UNDO or PRINT.`);
    }
  }
  return { ok: true, input: { ops } };
}

/** The current list as linked nodes: the brute's array, or the optimal's chain read from its head. */
function draw(v: Readonly<Record<string, unknown>>): Viz {
  let values: number[] = [];
  if (Array.isArray(v['list'])) {
    values = v['list'].filter((x): x is number => typeof x === 'number');
  } else {
    const ed = v['ed'];
    let p: unknown = v['this.head'] !== undefined ? v['this.head'] : ed !== null && typeof ed === 'object' ? (ed as { head?: unknown }).head : null;
    while (p !== null && typeof p === 'object' && values.length < 40) {
      const node = p as { val?: unknown; next?: unknown };
      values.push(typeof node.val === 'number' ? node.val : 0);
      p = node.next;
    }
  }
  const nodes = values.map((value, id) => ({ id, value, next: id + 1 < values.length ? id + 1 : null }));
  return { kind: 'list', nodes, head: nodes.length > 0 ? 0 : null, marks: {} };
}

export const editorWithUndoableListChanges = problem<In, string[]>({
  id: 'editor-with-undoable-list-changes',
  title: 'Editor with Undoable List Changes',
  source: restCredit(1464, 'Editor with Undoable List Changes', [tufPage('editor-with-undoable-list-changes', 'Editor with Undoable List Changes')]),
  family: 'stack-queue',
  catalogueIds: ['t1464'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "INSERT <index> <value>", "DELETE <index>", "UNDO", "PRINT". Indices -${S(MAX_I)} to ${S(MAX_I)} (bad ones give INVALID), values -${S(MAX_X)} to ${S(MAX_X)}. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; indices -${S(MAX_I)} to ${S(MAX_I)}; values -${S(MAX_X)} to ${S(MAX_X)}. (The original allows 10^4 operations, indices -10^4 to 10^4 and values up to 10^9 in size.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const done: Op[] = [];
    const rebuild = (): number[] => {
      let a: number[] = [];
      for (const d of done) {
        if (d[0] === 'INSERT') a = [...a.slice(0, d[1]), d[2], ...a.slice(d[1])];
        else if (d[0] === 'DELETE') a = [...a.slice(0, d[1]), ...a.slice(d[1] + 1)];
      }
      return a;
    };
    const out: string[] = [];
    for (const op of ops) {
      const len = rebuild().length;
      if (op[0] === 'INSERT') {
        if (op[1] < 0 || op[1] > len) out.push('INVALID');
        else {
          done.push(op);
          out.push('');
        }
      } else if (op[0] === 'DELETE') {
        if (op[1] < 0 || op[1] >= len) out.push('INVALID');
        else {
          done.push(op);
          out.push('');
        }
      } else if (op[0] === 'UNDO') {
        out.push(done.pop() === undefined ? 'EMPTY HISTORY' : '');
      } else {
        out.push(rebuild().join(' '));
      }
    }
    return out;
  },
  format: (o) => o.map((s) => JSON.stringify(s)).join(', '),
  pic: draw,
  brute: {
    name: 'Save a full copy of the list before every change',
    idea: 'Keep the list as a plain array. Before each successful insert or delete, push a complete copy of the array onto a stack; undo just pops the last copy back. It is hard to get wrong, but every change copies the whole list, so time and memory grow with the list size times the number of changes.',
    watch: ['list', 'saved', 'out', 'op'],
    listing: `function solve({ ops }) {
  let list = [];
  const saved = [];
  const out = [];
  for (const op of ops) {
    if (op[0] === 'INSERT') {
      if (op[1] < 0 || op[1] > list.length) {
        out.push('INVALID');
      } else {
        saved.push(list.slice());
        list.splice(op[1], 0, op[2]);
        out.push('');
      }
    } else if (op[0] === 'DELETE') {
      if (op[1] < 0 || op[1] >= list.length) {
        out.push('INVALID');
      } else {
        saved.push(list.slice());
        list.splice(op[1], 1);
        out.push('');
      }
    } else if (op[0] === 'UNDO') {
      if (saved.length === 0) {
        out.push('EMPTY HISTORY');
      } else {
        list = saved.pop();
        out.push('');
      }
    } else {
      out.push(list.join(' '));
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts the list as an empty array.', 'The editor begins with nothing in it.', 'A let, because undo replaces the whole array.', 'A linked list is what the problem has in mind; an array is simpler to copy.', 'Holding a sequence that changes.'),
      N(3, 'Creates saved, a stack of earlier versions of the list.', 'Undo needs the version from before the last change.', 'Each successful change pushes a copy; undo pops one.', 'Saving only how to reverse each change is the optimal idea.', 'Undo by snapshots (the memento pattern).'),
      N(4, 'Creates out, one result per operation.', 'Every call returns a string, even when it is empty.', 'An array that grows by one push per operation.', 'Printing as we go would mix output with work.', 'Collecting results of a call sequence.'),
      N(5, 'Takes the next operation.', 'Operations must run in the given order.', 'for...of walks the list once.', 'An index loop reads the same operations.', 'Replaying a call sequence.'),
      N(6, 'Checks whether the operation is an insert.', 'Each kind of operation is handled differently.', 'Compares the command word with INSERT.', 'A table of handlers keyed by command would replace the chain.', 'Dispatching on a command tag.'),
      N(7, 'Rejects an insert position outside 0 to the current length.', 'Inserting at the length appends; anything beyond, or negative, has no place.', 'Compares op[1] with 0 and with list.length.', 'Clamping the index would silently change the meaning of the call.', 'Validating an index before using it.'),
      N(8, 'Reports INVALID for the bad insert.', 'A failed change must not be recorded, so nothing else happens.', 'Pushes the word INVALID.', 'Throwing an error would stop the whole replay.', 'Rejecting bad input politely.'),
      N(10, 'Saves a copy of the list as it is before the insert.', 'Undo will need exactly this version back.', 'slice copies the array; saving the array itself would be changed by splice.', 'Pushing list without slice is the classic aliasing bug.', 'Undo by snapshots.'),
      N(11, 'Inserts the value at the requested index.', 'Everything from that index onward shifts right by one.', 'splice(index, 0, value) removes nothing and inserts one item.', 'A linked list would insert by relinking two pointers.', 'Inserting into an array.'),
      N(12, 'Reports success with an empty string.', 'A successful change returns an empty result.', 'Pushes "" for this call.', 'Returning true would not match the expected string results.', 'Reporting success.'),
      N(14, 'Takes the branch for a delete.', 'Deletes have their own range of valid indices.', 'Compares the command word with DELETE.', 'A handler table keyed by command would do the same.', 'Dispatching on a command tag.'),
      N(15, 'Rejects a delete index outside 0 to length - 1.', 'Only existing positions can be removed; an empty list has none.', 'Compares op[1] with 0 and with list.length.', 'Using > instead of >= would allow deleting one past the end.', 'Validating an index before using it.'),
      N(16, 'Reports INVALID for the bad delete.', 'Nothing changes and nothing is recorded.', 'Pushes the word INVALID.', 'Throwing would stop the whole replay.', 'Rejecting bad input politely.'),
      N(18, 'Saves a copy of the list before the delete.', 'Undo must restore the removed value at the same place.', 'slice copies the array before splice changes it.', 'Saving just the removed value and index is the cheaper idea.', 'Undo by snapshots.'),
      N(19, 'Removes the item at the index.', 'Everything after it shifts left by one.', 'splice(index, 1) removes exactly one item.', 'A linked list would unlink one node.', 'Deleting from an array.'),
      N(20, 'Reports success with an empty string.', 'The delete went through.', 'Pushes "" for this call.', 'A boolean would not match the expected results.', 'Reporting success.'),
      N(22, 'Takes the branch for undo.', 'Undo reverses the latest successful change.', 'Compares the command word with UNDO.', 'A handler table keyed by command would do the same.', 'Dispatching on a command tag.'),
      N(23, 'Checks whether there is any change left to undo.', 'With no saved versions there is nothing to go back to.', 'Looks at the length of the saved stack.', 'Popping first and testing for undefined works too.', 'Guarding an empty stack.'),
      N(24, 'Reports EMPTY HISTORY.', 'The problem asks for this message when undo has nothing to reverse.', 'Pushes the message; the list is unchanged.', 'Silently ignoring the call would hide the situation.', 'Handling an empty history.'),
      N(26, 'Puts the saved version back as the current list.', 'That version is exactly how the list looked before the last change.', 'pop removes it from the stack, so undo itself is not recorded.', 'Pushing the current list first would make redo possible.', 'Undo by snapshots.'),
      N(27, 'Reports success with an empty string.', 'The undo went through.', 'Pushes "" for this call.', 'A boolean would not match the expected results.', 'Reporting success.'),
      N(30, 'Prints the list as values separated by single spaces.', 'PRINT returns the current contents as text.', 'join(\' \') gives "" for an empty list.', 'Building the string by hand risks a trailing space.', 'Turning a sequence into output text.'),
      N(33, 'Returns the result of every operation.', 'Each position matches the operation at the same position.', 'out holds one string per operation.', 'Returning only the PRINT results would lose the error messages.', 'Answering a call sequence.'),
    ],
    complexity: { time: 'O(q · n)', space: 'O(q · n)', reason: 'Each of the q operations may copy or shift the whole list of up to n values, and every successful change keeps a full copy.' },
  },
  optimal: {
    name: 'Linked list plus a stack of reversible actions',
    idea: 'Keep a singly linked list and, for each successful change, push a small record of what happened: the insert\'s index, or the delete\'s index together with the removed value. Undo pops the record and does the opposite: delete at that index, or insert the saved value back at that index. Nothing is ever copied.',
    watch: ['ed', 'out', 'op', 'this.head', 'this.count', 'this.history', 'i', 'x', 'last', 'vals', 'node', 'prev', 'k'],
    listing: `function solve({ ops }) {
  const ed = new UndoLinkedList();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'INSERT') {
      out.push(ed.insertNode(op[1], op[2]));
    } else if (op[0] === 'DELETE') {
      out.push(ed.deleteNode(op[1]));
    } else if (op[0] === 'UNDO') {
      out.push(ed.undo());
    } else {
      out.push(ed.printList());
    }
  }
  return out;
}
class UndoLinkedList {
  constructor() {
    this.head = null;
    this.count = 0;
    this.history = [];
  }
  insertNode(i, x) {
    if (i < 0 || i > this.count) return 'INVALID';
    this.place(i, x);
    this.history.push(['INSERT', i, x]);
    return '';
  }
  deleteNode(i) {
    if (i < 0 || i >= this.count) return 'INVALID';
    const x = this.cut(i);
    this.history.push(['DELETE', i, x]);
    return '';
  }
  undo() {
    if (this.history.length === 0) return 'EMPTY HISTORY';
    const last = this.history.pop();
    if (last[0] === 'INSERT') {
      this.cut(last[1]);
    } else {
      this.place(last[1], last[2]);
    }
    return '';
  }
  printList() {
    const vals = [];
    for (let node = this.head; node !== null; node = node.next) {
      vals.push(node.val);
    }
    return vals.join(' ');
  }
  place(i, x) {
    if (i === 0) {
      this.head = { val: x, next: this.head };
    } else {
      let prev = this.head;
      for (let k = 1; k < i; k++) {
        prev = prev.next;
      }
      prev.next = { val: x, next: prev.next };
    }
    this.count++;
  }
  cut(i) {
    let x = 0;
    if (i === 0) {
      x = this.head.val;
      this.head = this.head.next;
    } else {
      let prev = this.head;
      for (let k = 1; k < i; k++) {
        prev = prev.next;
      }
      x = prev.next.val;
      prev.next = prev.next.next;
    }
    this.count--;
    return x;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the editor, an empty UndoLinkedList called ed.', 'All operations act on this one object.', 'new runs the constructor below.', 'Several editors would need separate objects; one is enough here.', 'Driving a designed class from a script.'),
      N(3, 'Creates out, one result per operation.', 'Every call returns a string, even an empty one.', 'An array that grows by one push per operation.', 'Printing directly would mix output with logic.', 'Collecting results of a call sequence.'),
      N(4, 'Takes the next operation.', 'Operations run in the given order.', 'for...of walks the list once.', 'An index loop would read the same operations.', 'Replaying a call sequence.'),
      N(5, 'Checks for an insert.', 'Each command maps to one method.', 'Compares the command word with INSERT.', 'A lookup table from command to method is the other option.', 'Dispatching on a command tag.'),
      N(6, 'Calls insertNode with the index and value and keeps its result.', 'The method validates, inserts and records the change.', 'Pushes the returned string onto out.', 'Validating here would spread the class\'s rules into the driver.', 'Calling a method per command.'),
      N(7, 'Takes the branch for a delete.', 'Deletes go to their own method.', 'Compares the command word with DELETE.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(8, 'Calls deleteNode with the index and keeps its result.', 'The method validates, removes and records the change.', 'Pushes the returned string onto out.', 'Checking the index here would duplicate the class\'s check.', 'Calling a method per command.'),
      N(9, 'Takes the branch for undo.', 'Undo has its own method.', 'Compares the command word with UNDO.', 'A lookup table would replace the chain.', 'Dispatching on a command tag.'),
      N(10, 'Calls undo and keeps its result.', 'undo reverses the latest successful change or reports an empty history.', 'Pushes the returned string onto out.', 'Undoing several steps at once would need a count argument.', 'Calling a method per command.'),
      N(12, 'Calls printList and keeps the text it returns.', 'The only remaining command is PRINT.', 'Pushes the space-separated values.', 'Exposing the nodes and joining here would break encapsulation.', 'Calling a method per command.'),
      N(15, 'Returns the result of every operation.', 'Positions match the operations.', 'out holds one string per operation.', 'Returning only PRINT results would hide the error messages.', 'Answering a call sequence.'),
      N(17, 'Declares the UndoLinkedList class.', 'The list, its size and its history belong together.', 'Methods only; fields are set in the constructor.', 'Separate global variables would work but are easy to mix up.', 'Designing a data structure as a class.'),
      N(18, 'The constructor runs once, when the editor is created.', 'It sets up an empty list and an empty history.', 'Sets the three fields below.', 'Lazy setup on first use would add checks everywhere.', 'Initialising an object.'),
      N(19, 'Sets head to null: the list has no nodes yet.', 'Every walk starts at head, and null means empty.', 'Nodes will be objects { val, next }.', 'A dummy head node would remove the index-0 special case.', 'Representing an empty linked list.'),
      N(20, 'Sets count to 0.', 'Index checks need the size without walking the list.', 'count changes by one with every insert or delete.', 'Walking the list to count would cost O(n) per check.', 'Caching a size beside the data.'),
      N(21, 'Creates history, the stack of successful changes.', 'Undo always reverses the most recent change first, last in first out.', 'An array used with push and pop.', 'Storing full copies of the list would waste memory.', 'An undo stack (the command pattern).'),
      N(23, 'Declares insertNode(i, x): put x at index i.', 'This is the public insert of the editor.', 'Validates, links the node, records the change.', 'Letting callers link nodes themselves would skip the history.', 'A public method of a designed class.'),
      N(24, 'Rejects an index below 0 or above the current count.', 'Index count means append; anything else has no place.', 'Returns INVALID at once, recording nothing.', 'Clamping would silently move the value somewhere else.', 'Validating an index before using it.'),
      N(25, 'Links a new node holding x in at index i.', 'The actual list change is shared with undo, so it lives in place.', 'Calls the helper place below.', 'Writing the pointer work twice would invite mismatches.', 'Reusing one primitive for do and undo.'),
      N(26, 'Records the insert as [INSERT, index, value].', 'Undo will delete at this index to reverse it.', 'Pushes a small array onto the history.', 'Recording a copy of the whole list costs O(n) per change.', 'An undo stack (the command pattern).'),
      N(27, 'Reports success with an empty string.', 'Successful changes return an empty result.', 'Returns the empty string "".', 'Returning true would not match the expected strings.', 'Reporting success.'),
      N(29, 'Declares deleteNode(i): remove the node at index i.', 'This is the public delete of the editor.', 'Validates, unlinks, records the change.', 'Deleting by value instead of index is a different problem.', 'A public method of a designed class.'),
      N(30, 'Rejects an index below 0 or at or above the count.', 'Only existing positions can be removed; an empty list has none.', 'Returns INVALID at once, recording nothing.', 'Using > instead of >= would let it run past the last node.', 'Validating an index before using it.'),
      N(31, 'Unlinks the node at index i and keeps its value x.', 'Undo needs the removed value to put it back.', 'The helper cut returns the value it removed.', 'Searching for the value later is impossible once it is gone.', 'Reusing one primitive for do and undo.'),
      N(32, 'Records the delete as [DELETE, index, value].', 'Undo will insert this value back at this index.', 'Pushes a small array onto the history.', 'Saving only the index would lose the value.', 'An undo stack (the command pattern).'),
      N(33, 'Reports success with an empty string.', 'The delete went through.', 'Returns the empty string "".', 'A boolean would not match the expected strings.', 'Reporting success.'),
      N(35, 'Declares undo(): reverse the latest successful change.', 'This is what the history stack is for.', 'Pops one record and applies its opposite.', 'Keeping a redo stack would also allow redo.', 'A public method of a designed class.'),
      N(36, 'Reports EMPTY HISTORY when nothing is left to undo.', 'Failed operations and earlier undos left no record.', 'Returns the message at once; the list is unchanged.', 'Ignoring the call silently would hide the state from the caller.', 'Guarding an empty stack.'),
      N(37, 'Takes the most recent change off the history.', 'Undo reverses changes in the opposite order they were made.', 'pop removes it, so the undo itself is not recorded.', 'Pushing an inverse record would turn undo into a change that can be undone.', 'Last in, first out.'),
      N(38, 'Checks whether that change was an insert.', 'An insert and a delete have opposite reversals.', 'Reads the record\'s tag.', 'Storing a ready-made inverse record would skip this test.', 'Dispatching on a command tag.'),
      N(39, 'Reverses an insert by removing the node at the same index.', 'The inserted node is still at that index, because later changes were undone first.', 'Calls cut with the recorded index.', 'Searching by value could remove the wrong equal value.', 'Applying the inverse operation.'),
      N(41, 'Reverses a delete by putting the saved value back at its index.', 'The list now looks exactly as it did before the delete.', 'Calls place with the recorded index and value.', 'Keeping deleted nodes for reuse is possible but saves little.', 'Applying the inverse operation.'),
      N(43, 'Reports success with an empty string.', 'The undo went through.', 'Returns the empty string "".', 'Returning the undone record would expose internals.', 'Reporting success.'),
      N(45, 'Declares printList(): the values as text.', 'PRINT needs the current contents in order.', 'Walks from head to the end.', 'Keeping a parallel array would double the bookkeeping.', 'A public method of a designed class.'),
      N(46, 'Starts vals, the list of values found on the walk.', 'They will be joined into one string.', 'An empty array, filled by the walk.', 'Building a string directly risks a stray space.', 'Collecting values from a walk.'),
      N(47, 'Walks node by node from head until the end (null).', 'Every value must appear, in list order.', 'node moves to node.next after each pass.', 'A while loop with a separate pointer is the same walk.', 'Traversing a linked list.'),
      N(48, 'Adds this node\'s value to vals.', 'The output lists every value in order.', 'push keeps the walk order.', 'Prepending would reverse the order.', 'Collecting values from a walk.'),
      N(50, 'Returns the values joined by single spaces.', 'An empty list must print as an empty string.', 'join(\' \') of an empty array is "".', 'Adding a space after each value leaves a trailing space.', 'Turning a sequence into output text.'),
      N(52, 'Declares place(i, x): link a new node with x in at index i.', 'Insert and undo-of-delete both need it.', 'Assumes i is valid; callers have checked.', 'Checking again here would be redundant.', 'A private helper shared by two operations.'),
      N(53, 'Checks whether the new node goes first.', 'Index 0 has no previous node; head itself changes.', 'Compares i with 0.', 'A dummy head node would remove this special case.', 'The head special case of linked lists.'),
      N(54, 'Makes the new node the head, pointing at the old head.', 'The old first node becomes the second.', 'One object literal { val, next }.', 'Setting head first would lose the old head.', 'Inserting at the front of a linked list.'),
      N(56, 'Starts prev at the head to find the node before index i.', 'The new node must be linked in right after that node.', 'prev is at index 0 now.', 'Keeping a tail pointer only helps appends.', 'Walking to a position.'),
      N(57, 'Steps forward until prev is at index i - 1.', 'That is the node whose next pointer changes.', 'k counts the position of prev, from 1 up to i - 1.', 'Walking to index i instead would need a pointer to go back.', 'Walking to a position.'),
      N(58, 'Moves prev one node forward.', 'prev is not yet at index i - 1.', 'prev becomes prev.next.', 'Recursion would walk the same way with more overhead.', 'Traversing a linked list.'),
      N(60, 'Links the new node between prev and prev\'s old next.', 'Two pointers change: the new node\'s next, then prev.next.', 'The literal reads prev.next before it is overwritten.', 'Overwriting prev.next first would lose the rest of the list.', 'Inserting into the middle of a linked list.'),
      N(62, 'Adds one to the count.', 'The list has one more node.', 'count grows by one.', 'Recounting by walking would cost O(n).', 'Keeping a cached size in step.'),
      N(64, 'Declares cut(i): unlink the node at index i and return its value.', 'Delete and undo-of-insert both need it.', 'Assumes i is valid; callers have checked.', 'Returning the node instead of the value would leak internals.', 'A private helper shared by two operations.'),
      N(65, 'Prepares x to hold the removed value.', 'Both branches below set it; it is returned at the end.', 'Starts at 0 and is overwritten.', 'Returning from inside each branch would duplicate the count update.', 'Declaring a result before branching.'),
      N(66, 'Checks whether the first node is being removed.', 'Removing index 0 moves head itself.', 'Compares i with 0.', 'A dummy head node would remove this special case.', 'The head special case of linked lists.'),
      N(67, 'Saves the value of the head node.', 'deleteNode records it so undo can restore it.', 'x takes head.val.', 'Saving after moving head would read the wrong node.', 'Reading before unlinking.'),
      N(68, 'Moves head to the second node, dropping the first.', 'Nothing points at the old head any more.', 'head becomes head.next (null if it was the only node).', 'Without garbage collection the old node would need freeing.', 'Deleting from the front of a linked list.'),
      N(70, 'Starts prev at the head to find the node before index i.', 'That node\'s next pointer must skip the removed node.', 'prev is at index 0 now.', 'A doubly linked list could step back instead.', 'Walking to a position.'),
      N(71, 'Steps forward until prev is at index i - 1.', 'Only the previous node can unlink the target.', 'k counts prev\'s position up to i - 1.', 'Walking to i itself would leave no way back.', 'Walking to a position.'),
      N(72, 'Moves prev one node forward.', 'prev has not reached index i - 1 yet.', 'prev becomes prev.next.', 'Recursion would walk the same way with more overhead.', 'Traversing a linked list.'),
      N(74, 'Saves the value of the node being removed.', 'deleteNode records it for a possible undo.', 'x takes prev.next.val.', 'Reading it after relinking would read the wrong node.', 'Reading before unlinking.'),
      N(75, 'Points prev past the removed node.', 'The removed node drops out of the chain.', 'prev.next becomes prev.next.next.', 'Clearing the removed node\'s own next is optional here.', 'Deleting from the middle of a linked list.'),
      N(77, 'Takes one off the count.', 'The list has one node fewer.', 'count shrinks by one.', 'Recounting by walking would cost O(n).', 'Keeping a cached size in step.'),
      N(78, 'Returns the removed value.', 'deleteNode stores it in the history; undo ignores it.', 'x holds the value read before unlinking.', 'Returning nothing would force a second walk to learn it.', 'Returning what was removed.'),
    ],
    complexity: { time: 'O(i) per operation', space: 'O(n + q)', reason: 'Insert, delete and each undo walk at most i nodes to the position; printing walks the whole list. The history holds one three-value record per change, never a copy.' },
  },
  teaching: {
    statement: 'Build an editor over a singly linked list of integers that starts empty. INSERT i x puts x at index i (0 to the current size is valid; i = size appends). DELETE i removes the node at index i (0 to size - 1 is valid). An invalid index, including any negative one, returns INVALID and changes nothing. A successful INSERT or DELETE returns an empty string and is recorded. UNDO reverses the most recent recorded change that has not been undone yet and returns an empty string, or returns EMPTY HISTORY if there is none; an undo is not itself recorded. PRINT returns the values separated by single spaces (empty string for an empty list). Return what each operation gives back.',
    inputFormat: 'ops: one operation per line: "INSERT i x", "DELETE i", "UNDO" or "PRINT".',
    outputFormat: 'One quoted string per operation, in order, separated by commas: "" for success, "INVALID", "EMPTY HISTORY", or the printed list.',
    intuition: 'An undo needs to know how to go back, not the whole past. An insert at i is reversed by a delete at i; a delete at i is reversed by inserting the removed value at i. Push that small record on a stack, and undo pops the newest one: last change, first undone.',
    bruteForce: 'Copy the entire list before each change and pop the copy on undo: O(n) time and memory per change.',
    optimal: 'Record [type, index, value] per change on a stack and apply the inverse on undo: O(i) per operation for the walk to the index, O(1) extra memory per change.',
    edgeCases: ['UNDO with an empty history returns EMPTY HISTORY, also after all changes have been undone.', 'A failed INSERT or DELETE is not recorded, so the next UNDO skips it.', 'Negative indices are always INVALID.', 'INSERT at index = size appends; DELETE on an empty list is INVALID.', 'PRINT on an empty list returns an empty string.'],
    mistakes: ['Recording failed operations, so an UNDO reverses something that never happened.', 'Forgetting to save the deleted value, so undo cannot restore it.', 'Pushing a record for the undo itself, which makes UNDO undo the undo.', 'Saving the live array instead of a copy in the snapshot approach.'],
    hints: ['What is the opposite of "insert at index i"? Of "delete at index i"?', 'Which change should the first UNDO reverse, and which data structure gives you that one first?', 'What must a delete remember so it can be put back exactly?'],
    interview: 'Name the command pattern: each change stores enough to invert itself, and an undo stack keeps them in order. Compare it with snapshotting (memento) and its memory cost, and mention that redo is a second stack.',
  },
  examples: [
    { name: 'Insert, delete, undo twice', raw: { ops: 'INSERT 0 4\nINSERT 1 9\nINSERT 1 6\nPRINT\nDELETE 0\nPRINT\nUNDO\nUNDO\nPRINT' }, why: 'The list becomes 4 6 9, then 6 9. The first UNDO puts 4 back at the front; the second removes the 6 inserted at index 1, leaving 4 9.' },
    { name: 'Nothing valid to do', raw: { ops: 'UNDO\nINSERT -1 5\nINSERT 1 5\nDELETE 0\nPRINT' }, why: 'There is no history yet; a negative index, an index past the end and a delete from the empty list are all INVALID; the list prints as an empty string.' },
    { name: 'Deep positions', raw: { ops: 'INSERT 0 1\nINSERT 1 2\nINSERT 2 3\nINSERT 3 -8\nDELETE 3\nDELETE 2\nUNDO\nPRINT\nUNDO\nPRINT' }, why: 'Inserts and deletes deep in the list make the walk to index i - 1 run; the two UNDOs restore 3 and then -8 at their old places.' },
  ],
  generate(rand) {
    const count = randInt(rand, 1, rand() < 0.3 ? 4 : MAX_OPS);
    const lines = Array.from({ length: count }, (): string => {
      const r = rand();
      if (r < 0.45) return `INSERT ${S(rand() < 0.1 ? -1 : randInt(rand, 0, 4))} ${S(randInt(rand, -MAX_X, MAX_X))}`;
      if (r < 0.65) return `DELETE ${S(rand() < 0.1 ? -2 : randInt(rand, 0, 4))}`;
      if (r < 0.88) return 'UNDO';
      return 'PRINT';
    });
    return { ops: lines.join('\n') };
  },
});
