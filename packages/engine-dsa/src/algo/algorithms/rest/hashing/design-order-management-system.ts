import type { Parsed, Viz } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, err, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Op = ['add', number, string, number] | ['modify', number, number] | ['cancel', number] | ['get', string, number];

interface In {
  readonly ops: Op[];
}

const MAX_OPS = 10;
const MAX_ID = 20;
const MAX_PRICE = 100;

const header = solveNote(
  'creates one OrderManagementSystem, replays every operation on it in order and returns the answer of each price lookup',
  'ops, a list of operations such as ["add", 3, "buy", 50] or ["get", "buy", 50]',
  'solve stands in for the judge: it builds the object once and makes one method call per operation.',
  'Design questions where a class keeps records that are added, changed, removed and searched.',
);

const TYPES = new Set(['buy', 'sell']);

function parseOps(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length === 0) return err('ops', 'Enter at least one operation, one per line (or separated by ;), such as "add 3 buy 50" or "get buy 50".');
  if (lines.length > MAX_OPS) return err('ops', `${S(lines.length)} operations is over the limit of ${S(MAX_OPS)}.`);
  const ops: Op[] = [];
  const used = new Set<number>();
  const active = new Set<number>();
  const isInt = (s: string | undefined, lo: number, hi: number): boolean => s !== undefined && /^\d+$/.test(s) && Number(s) >= lo && Number(s) <= hi;
  for (const [k, line] of lines.entries()) {
    const p = line.toLowerCase().split(/[\s,]+/).filter((x) => x.length > 0);
    const at = `Operation ${S(k + 1)} ("${line}")`;
    const name = p[0];
    const idBad = `${at}: the order id must be a whole number from 1 to ${S(MAX_ID)}.`;
    const priceBad = `${at}: the price must be a whole number from 1 to ${S(MAX_PRICE)}.`;
    if (name === 'add') {
      if (p.length !== 4) return err('ops', `${at}: write add <id> <buy|sell> <price>.`);
      if (!isInt(p[1], 1, MAX_ID)) return err('ops', idBad);
      if (!TYPES.has(p[2] ?? '')) return err('ops', `${at}: the type must be buy or sell.`);
      if (!isInt(p[3], 1, MAX_PRICE)) return err('ops', priceBad);
      const id = Number(p[1]);
      if (used.has(id)) return err('ops', `${at}: order ${S(id)} was already added; every order id is used once.`);
      used.add(id);
      active.add(id);
      ops.push(['add', id, p[2] ?? 'buy', Number(p[3])]);
    } else if (name === 'modify' || name === 'cancel') {
      if (p.length !== (name === 'modify' ? 3 : 2)) return err('ops', name === 'modify' ? `${at}: write modify <id> <newPrice>.` : `${at}: write cancel <id>.`);
      if (!isInt(p[1], 1, MAX_ID)) return err('ops', idBad);
      const id = Number(p[1]);
      if (!active.has(id)) return err('ops', `${at}: order ${S(id)} is not an active order (add it first; a cancelled order cannot be changed).`);
      if (name === 'modify') {
        if (!isInt(p[2], 1, MAX_PRICE)) return err('ops', priceBad);
        ops.push(['modify', id, Number(p[2])]);
      } else {
        active.delete(id);
        ops.push(['cancel', id]);
      }
    } else if (name === 'get') {
      if (p.length !== 3) return err('ops', `${at}: write get <buy|sell> <price>.`);
      if (!TYPES.has(p[1] ?? '')) return err('ops', `${at}: the type must be buy or sell.`);
      if (!isInt(p[2], 1, MAX_PRICE)) return err('ops', priceBad);
      ops.push(['get', p[1] ?? 'buy', Number(p[2])]);
    } else {
      return err('ops', `${at}: start with add, modify, cancel or get.`);
    }
  }
  return { ok: true, input: { ops } };
}

/** The ids of the added orders, the current one marked, beside the system's memory. */
function draw(v: Readonly<Record<string, unknown>>, input: In, table: ReadonlyArray<readonly [string, string]>, hot: string | null): Viz {
  const ids = input.ops.flatMap((op) => (op[0] === 'add' ? [op[1]] : []));
  const id = v['id'];
  const k = typeof id === 'number' ? ids.indexOf(id) : -1;
  return hashViz(ids, table, k < 0 ? null : k, hot, hot === null ? null : table.some(([key]) => key === hot));
}

export const designOrderManagementSystem = problem<In, number[][]>({
  id: 'design-order-management-system',
  title: 'Design Order Management System',
  source: restCredit(623, 'Design Order Management System', [tufPage('design-order-management-system', 'Design Order Management System')]),
  family: 'hashing',
  catalogueIds: ['t0623'],
  fields: [
    {
      name: 'ops',
      label: 'Operations',
      hint: `One per line (or separated by ;): "add <id> <buy|sell> <price>", "modify <id> <newPrice>", "cancel <id>", "get <buy|sell> <price>". Ids 1 to ${S(MAX_ID)}, each added once; modify and cancel only active orders; prices 1 to ${S(MAX_PRICE)}. 1 to ${S(MAX_OPS)} operations.`,
      multiline: true,
    },
  ],
  limits: `1–${S(MAX_OPS)} operations; ids 1–${S(MAX_ID)}, each added once; prices 1–${S(MAX_PRICE)}. (The original allows 2,000 operations, ids up to 2,000 and prices up to 10⁹.)`,
  parse: (raw) => parseOps(raw['ops']),
  oracle({ ops }) {
    const answers: number[][] = [];
    ops.forEach((op, k) => {
      if (op[0] !== 'get') return;
      const found: number[] = [];
      for (const added of ops.slice(0, k)) {
        if (added[0] !== 'add' || added[2] !== op[1]) continue;
        let price = added[3];
        let alive = true;
        for (const later of ops.slice(0, k)) {
          if (later[0] === 'modify' && later[1] === added[1]) price = later[2];
          if (later[0] === 'cancel' && later[1] === added[1]) alive = false;
        }
        if (alive && price === op[2]) found.push(added[1]);
      }
      answers.push(found);
    });
    return answers;
  },
  format: (o) => (o.length === 0 ? '(no get calls)' : o.map((ids) => `[${[...ids].sort((a, b) => a - b).join(', ')}]`).join(', ')),
  pic(v, input) {
    const byKey = v['this.byKey'] instanceof Map ? (v['this.byKey'] as Map<string, Set<number>>) : new Map<string, Set<number>>();
    const table = [...byKey].map(([key, ids]) => [key, ids instanceof Set && ids.size > 0 ? [...ids].join(', ') : '(none)'] as const);
    const type = v['type'];
    const price = typeof v['price'] === 'number' ? v['price'] : null;
    const hot = typeof v['key'] === 'string' ? v['key'] : typeof type === 'string' && price !== null ? `${type} ${S(price)}` : null;
    return draw(v, input, table, hot);
  },
  brute: {
    name: 'Keep a plain list of orders and scan it',
    idea: 'Store every order as a record {id, type, price, active} in one list. Changing or cancelling an order scans the list for its id; a price lookup scans the whole list for active orders of that type and price. Simple, but every operation costs time proportional to the number of orders ever added.',
    watch: ['op', 'id', 'type', 'price', 'o', 'ids', 'this.orders', 'out'],
    pic(v, input) {
      const orders = Array.isArray(v['this.orders']) ? (v['this.orders'] as Array<{ id: number; type: string; price: number; active: boolean }>) : [];
      const table = orders.map((o) => [`#${S(o.id)}`, `${o.type} ${S(o.price)}${o.active ? '' : ' (cancelled)'}`] as const);
      const o = v['o'] as { id?: unknown } | undefined;
      const id = typeof v['id'] === 'number' ? v['id'] : typeof o?.id === 'number' ? o.id : null;
      return draw({ ...v, id }, input, table, id === null ? null : `#${S(id)}`);
    },
    listing: `function solve({ ops }) {
  const oms = new OrderManagementSystem();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'add') {
      oms.addOrder(op[1], op[2], op[3]);
    } else if (op[0] === 'modify') {
      oms.modifyOrder(op[1], op[2]);
    } else if (op[0] === 'cancel') {
      oms.cancelOrder(op[1]);
    } else {
      out.push(oms.getOrdersAtPrice(op[1], op[2]));
    }
  }
  return out;
}
class OrderManagementSystem {
  constructor() {
    this.orders = [];
  }
  addOrder(id, type, price) {
    this.orders.push({ id, type, price, active: true });
  }
  modifyOrder(id, price) {
    for (const o of this.orders) {
      if (o.id === id) {
        o.price = price;
      }
    }
  }
  cancelOrder(id) {
    for (const o of this.orders) {
      if (o.id === id) {
        o.active = false;
      }
    }
  }
  getOrdersAtPrice(type, price) {
    const ids = [];
    for (const o of this.orders) {
      if (o.active && o.type === type && o.price === price) {
        ids.push(o.id);
      }
    }
    return ids;
  }
}`,
    notes: [
      header,
      N(2, 'Creates the OrderManagementSystem object, oms.', 'Every operation must reach the same object, which remembers all orders.', 'new runs the constructor once, before any operation.', 'Loose lists inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of lookup answers.', 'Only getOrdersAtPrice returns something; the other operations return nothing.', 'Each get pushes one list of ids.', 'Recording a null for every void call would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations must run in the given order: a lookup sees only what came before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is an add.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Adds the order with its id, type and price.', 'A new order becomes active at that price.', 'The method stores the record; it returns nothing.', 'Passing an object instead of three arguments would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op is a modify.', 'A modify changes one active order\'s price.', 'Reached only when the earlier test failed and this one holds.', 'Testing all four names with separate ifs would repeat work.', 'The middle arms of an if-chain dispatch.'),
      N(8, 'Changes the order\'s price.', 'The order must now be found at its new price, not the old one.', 'Passes the id and the new price.', 'Cancelling and re-adding would also move it but breaks the "id used once" rule.', 'Updating a record through the class.'),
      N(9, 'Takes this branch when op is a cancel.', 'A cancel removes one active order from every future lookup.', 'Reached only when the earlier tests failed and this one holds.', 'Testing all four names with separate ifs would repeat work.', 'The middle arms of an if-chain dispatch.'),
      N(10, 'Cancels the order.', 'A cancelled order must never appear in a lookup again.', 'Passes only the id; the system knows the rest.', 'Setting its price to 0 would be a hack that breaks if price 0 were ever allowed.', 'Removing a record through the class.'),
      N(12, 'Looks up the active orders of this type and price and saves the answer.', 'This is the only operation whose result the judge checks.', 'The returned list of ids is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(15, 'Returns every lookup\'s answer, in order.', 'All operations have been replayed.', 'out holds one id list per get.', 'Returning only the last lookup would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(17, 'Declares the OrderManagementSystem class.', 'The problem asks for an object holding orders between calls.', 'The class body holds only methods; the list is set in the constructor.', 'A closure over a list would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(18, 'Runs when a new system is created.', 'The system must start with no orders.', 'It takes no arguments.', 'Creating the list lazily on the first add adds a check to every call.', 'Setting up an object\'s state once.'),
      N(19, 'Starts this.orders as an empty list.', 'Every order ever added will be kept here as one record.', 'A plain array of {id, type, price, active} objects.', 'A map from id to record would make modify and cancel O(1) (one step toward the optimal version).', 'Keeping all records in one list.'),
      N(21, 'Defines addOrder(id, type, price).', 'The judge calls it to place a new order.', 'It receives the three fields of the order.', 'Returning the new record would leak internal state.', 'A write method of a design class.'),
      N(22, 'Appends the new order as an active record.', 'Lookups must be able to find it from now on.', 'push adds {id, type, price, active: true} at the end.', 'Keeping cancelled orders as inactive records (instead of deleting) keeps the scan simple.', 'Inserting a record into a list.'),
      N(24, 'Defines modifyOrder(id, price).', 'The judge calls it to change an order\'s price.', 'It receives the id and the new price.', 'Taking the old price too would let the caller get it wrong.', 'An update method of a design class.'),
      N(25, 'Takes the next stored order o.', 'The order to change has to be found by its id.', 'for…of scans the whole list.', 'A map from id to record finds it in O(1).', 'Linear search in a list of records.'),
      N(26, 'Checks whether o is the order being modified.', 'Only that one order\'s price may change.', 'Ids are unique, so at most one record matches.', 'Breaking out after the match would save a little time.', 'Matching a record by key.'),
      N(27, 'Sets the order\'s price to the new value.', 'Later lookups must find it at the new price.', 'The record is changed in place, so the list sees it.', 'Replacing the record with a fresh object works too.', 'Updating a field of a stored record.'),
      N(31, 'Defines cancelOrder(id).', 'The judge calls it to withdraw an order.', 'It receives only the id.', 'Deleting from the list with splice would shift every later record.', 'A delete method of a design class.'),
      N(32, 'Takes the next stored order o.', 'The order to cancel has to be found by its id.', 'for…of scans the whole list.', 'A map from id to record finds it in O(1).', 'Linear search in a list of records.'),
      N(33, 'Checks whether o is the order being cancelled.', 'Only that order is withdrawn.', 'Ids are unique, so at most one record matches.', 'Breaking out after the match would save a little time.', 'Matching a record by key.'),
      N(34, 'Marks the order as no longer active.', 'Lookups skip inactive records, so it disappears from every answer.', 'The flag is flipped in place.', 'Removing the record outright also works but costs a shift of the list.', 'Soft-deleting a record with a flag.'),
      N(38, 'Defines getOrdersAtPrice(type, price).', 'The judge calls it to ask which active orders sit at a price.', 'It receives the type and the price and returns a list of ids.', 'Returning whole records would leak internal state.', 'A query method of a design class.'),
      N(39, 'Starts ids, the matching order ids.', 'The answer may hold several ids, or none.', 'A fresh empty list per lookup.', 'Reusing one list across calls would mix answers.', 'Collecting the results of a query.'),
      N(40, 'Takes the next stored order o.', 'Any order could match, so all must be checked.', 'for…of scans the whole list, cancelled records included.', 'A map from (type, price) to ids answers without scanning (the optimal version).', 'A full scan for a query.'),
      N(41, 'Checks that o is active and has the asked type and price.', 'Only live orders at exactly that type and price belong in the answer.', 'All three tests must hold; && stops at the first false one.', 'Forgetting o.active would return cancelled orders.', 'Filtering records on several fields.'),
      N(42, 'Adds o\'s id to the answer.', 'This order matches the query.', 'push appends the id.', 'The problem allows any order of ids, so no sorting is needed here.', 'Collecting a match.'),
      N(45, 'Returns the matching ids.', 'Every stored order has been checked.', 'An empty list means no active order matches.', 'Returning null for "none" would make callers check for it.', 'The end of a query scan.'),
    ],
    complexity: { time: 'O(n) per operation', space: 'O(n)', reason: 'modify, cancel and get each scan the list of all n orders ever added; the list keeps one record per order, cancelled ones included.' },
  },
  optimal: {
    name: 'Two hash maps: id → order, (type, price) → set of ids',
    idea: 'Keep one map from order id to its [type, price], and a second map from the key "type price" to the set of active ids at that key. Adding puts the id in its key\'s set; modifying moves it from the old key\'s set to the new one; cancelling removes it. A lookup just reads one set. Every operation is O(1) on average, plus the size of the answer for a lookup.',
    watch: ['op', 'id', 'type', 'price', 'old', 'key', 'ids', 'this.byId', 'this.byKey', 'out'],
    listing: `function solve({ ops }) {
  const oms = new OrderManagementSystem();
  const out = [];
  for (const op of ops) {
    if (op[0] === 'add') {
      oms.addOrder(op[1], op[2], op[3]);
    } else if (op[0] === 'modify') {
      oms.modifyOrder(op[1], op[2]);
    } else if (op[0] === 'cancel') {
      oms.cancelOrder(op[1]);
    } else {
      out.push(oms.getOrdersAtPrice(op[1], op[2]));
    }
  }
  return out;
}
class OrderManagementSystem {
  constructor() {
    this.byId = new Map();
    this.byKey = new Map();
  }
  addOrder(id, type, price) {
    this.byId.set(id, [type, price]);
    this.place(id, type + ' ' + price);
  }
  modifyOrder(id, price) {
    const [type, old] = this.byId.get(id);
    this.byKey.get(type + ' ' + old).delete(id);
    this.byId.set(id, [type, price]);
    this.place(id, type + ' ' + price);
  }
  cancelOrder(id) {
    const [type, price] = this.byId.get(id);
    this.byKey.get(type + ' ' + price).delete(id);
    this.byId.delete(id);
  }
  getOrdersAtPrice(type, price) {
    const ids = this.byKey.get(type + ' ' + price);
    if (ids === undefined) {
      return [];
    }
    return [...ids];
  }
  place(id, key) {
    if (!this.byKey.has(key)) {
      this.byKey.set(key, new Set());
    }
    this.byKey.get(key).add(id);
  }
}`,
    notes: [
      header,
      N(2, 'Creates the OrderManagementSystem object, oms.', 'Every operation must reach the same object, which holds both maps.', 'new runs the constructor once, before any operation.', 'Loose maps inside solve would hide the class the problem asks for.', 'The first step of any design problem: build the object.'),
      N(3, 'Starts out, the list of lookup answers.', 'Only getOrdersAtPrice returns something; the other operations return nothing.', 'Each get pushes one list of ids.', 'Recording a null for every void call would also work but adds noise.', 'Collecting the answers of a script of calls.'),
      N(4, 'Takes the next operation op.', 'Operations must run in the given order: a lookup sees only what came before it.', 'for…of walks the parsed operations.', 'Indexing with a counter works the same.', 'Replaying a script of method calls.'),
      N(5, 'Checks whether op is an add.', 'The first word decides which method to call.', 'op[0] holds the operation name.', 'A table from name to method would avoid the if-chain.', 'Dispatching on a command name.'),
      N(6, 'Adds the order with its id, type and price.', 'A new order becomes active at that price.', 'The method updates both maps; it returns nothing.', 'Passing an object instead of three arguments would change the required interface.', 'Running a void method of a design class.'),
      N(7, 'Takes this branch when op is a modify.', 'A modify changes one active order\'s price.', 'Reached only when the earlier test failed and this one holds.', 'Testing all four names with separate ifs would repeat work.', 'The middle arms of an if-chain dispatch.'),
      N(8, 'Changes the order\'s price.', 'The order must now be found at its new price, not the old one.', 'Passes the id and the new price.', 'Cancelling and re-adding would also move it but breaks the "id used once" rule.', 'Updating a record through the class.'),
      N(9, 'Takes this branch when op is a cancel.', 'A cancel removes one active order from every future lookup.', 'Reached only when the earlier tests failed and this one holds.', 'Testing all four names with separate ifs would repeat work.', 'The middle arms of an if-chain dispatch.'),
      N(10, 'Cancels the order.', 'A cancelled order must never appear in a lookup again.', 'Passes only the id; the system finds the rest in byId.', 'Setting its price to 0 would be a hack that breaks if price 0 were ever allowed.', 'Removing a record through the class.'),
      N(12, 'Looks up the active orders of this type and price and saves the answer.', 'This is the only operation whose result the judge checks.', 'The returned list of ids is pushed onto out.', 'Printing it would leave nothing to compare.', 'Running a query method and keeping its result.'),
      N(15, 'Returns every lookup\'s answer, in order.', 'All operations have been replayed.', 'out holds one id list per get.', 'Returning only the last lookup would hide the earlier ones.', 'The end of a replayed sequence of calls.'),
      N(17, 'Declares the OrderManagementSystem class.', 'The problem asks for an object holding orders between calls.', 'The class body holds only methods; the maps are set in the constructor.', 'A closure over two maps would also work in JavaScript.', 'Design questions that wrap state behind methods.'),
      N(18, 'Runs when a new system is created.', 'The system must start with no orders.', 'It takes no arguments.', 'Creating the maps lazily adds a check to every call.', 'Setting up an object\'s state once.'),
      N(19, 'Starts this.byId, from order id to [type, price].', 'modify and cancel get only an id, and must find which group the order sits in.', 'A Map keyed by the numeric id.', 'An array indexed by id works too because ids are small whole numbers.', 'A primary index: record by key.'),
      N(20, 'Starts this.byKey, from "type price" to the set of active ids.', 'A lookup must answer without scanning every order.', 'A Map keyed by a string such as "buy 50"; each value is a Set of ids.', 'Nested maps type → price → set avoid building a string key, at the cost of more code.', 'A secondary index: keys grouped by a field value.'),
      N(22, 'Defines addOrder(id, type, price).', 'The judge calls it to place a new order.', 'It receives the three fields of the order.', 'Returning anything would go beyond the required interface.', 'A write method of a design class.'),
      N(23, 'Records the order\'s type and price under its id.', 'modify and cancel will need them to find the order\'s group.', 'set stores the pair [type, price].', 'Storing only the price would force a guess of the type later.', 'Filling the primary index.'),
      N(24, 'Puts the id into the set for its "type price" key.', 'Lookups at this type and price must now include it.', 'The helper place creates the set if needed, then adds the id.', 'Repeating the create-if-missing code in each method would duplicate it.', 'Filling the secondary index.'),
      N(26, 'Defines modifyOrder(id, price).', 'The judge calls it to change an order\'s price.', 'It receives the id and the new price.', 'Taking the old price too would let the caller get it wrong.', 'An update method of a design class.'),
      N(27, 'Reads the order\'s type and its old price.', 'The id must leave the set of its old key before joining the new one.', 'get returns the stored pair; destructuring names them type and old.', 'Scanning every set for the id would cost O(n).', 'Looking up the current state before changing it.'),
      N(28, 'Removes the id from its old key\'s set.', 'The order must no longer be found at its old price.', 'delete on the Set is O(1); the empty set may stay behind harmlessly.', 'Deleting the key when the set becomes empty saves memory.', 'Moving an item out of an index group.'),
      N(29, 'Records the new price under the id.', 'A later modify or cancel needs the current price.', 'set overwrites the old pair; the type is unchanged.', 'Mutating the stored array in place works too.', 'Keeping the primary index up to date.'),
      N(30, 'Puts the id into the set for the new key.', 'Lookups at the new price must now include it.', 'Same helper as in addOrder.', 'Skipping this when the price is unchanged would save a tiny step.', 'Moving an item into an index group.'),
      N(32, 'Defines cancelOrder(id).', 'The judge calls it to withdraw an order.', 'It receives only the id.', 'Keeping cancelled orders with a flag would make lookups filter them.', 'A delete method of a design class.'),
      N(33, 'Reads the order\'s type and price.', 'They name the set that holds the id.', 'get returns the stored pair; destructuring names them.', 'Scanning every set for the id would cost O(n).', 'Looking up a record before deleting it.'),
      N(34, 'Removes the id from its key\'s set.', 'A cancelled order must never be returned by a lookup.', 'delete on the Set is O(1).', 'Leaving it in and checking a flag at lookup time costs every lookup.', 'Removing an item from an index group.'),
      N(35, 'Forgets the order in byId.', 'The order is no longer active; it will never be modified or cancelled again.', 'delete removes the id entry.', 'Keeping it would only waste memory.', 'Removing a record from the primary index.'),
      N(37, 'Defines getOrdersAtPrice(type, price).', 'The judge calls it to ask which active orders sit at a price.', 'It receives the type and the price and returns a list of ids.', 'Returning the live Set would let callers change the system\'s state.', 'A query method of a design class.'),
      N(38, 'Fetches ids, the set for this type and price.', 'The set already holds exactly the active matching ids.', 'One map lookup; undefined if no order was ever placed at this key.', 'Scanning all orders (the brute force) costs O(n).', 'Answering a query from an index.'),
      N(39, 'Checks whether no order was ever placed at this key.', 'There is no set to copy, so the answer is empty.', 'ids is undefined exactly when the key was never used.', 'Pre-creating sets for every key is impossible: prices go up to 10⁹.', 'Handling a missing key in a map.'),
      N(40, 'Returns an empty list.', 'No active order has this type and price.', 'A fresh empty array.', 'Returning null would make callers check for it.', 'The empty answer of a query.'),
      N(42, 'Returns a copy of the matching ids.', 'The answer is a list, and the caller must not hold the internal set.', 'Spreading the Set into an array copies its ids.', 'Array.from(ids) does the same.', 'Returning a snapshot of internal state.'),
      N(44, 'Defines place(id, key), a helper used by add and modify.', 'Both need "create the set if missing, then add the id".', 'It receives the id and the "type price" key.', 'Inlining it twice would duplicate three lines.', 'Factoring a shared step into a private method.'),
      N(45, 'Checks whether this key has no set yet.', 'The first order at a type and price needs a new set.', 'has is an O(1) map test.', 'Using get(key) ?? new Set() and always setting works too.', 'Create-if-missing on a map of collections.'),
      N(46, 'Creates an empty set for this key.', 'Without it, the next line would have nothing to add to.', 'set stores a new Set under the key.', 'An array of ids would make deleting an id O(n).', 'Lazily creating a group in an index.'),
      N(48, 'Adds the id to the key\'s set.', 'The order is now found by lookups at this type and price.', 'add on a Set is O(1) and ignores duplicates.', 'Pushing onto an array would allow duplicates and slow deletes.', 'Filling a group in an index.'),
    ],
    complexity: { time: 'O(1) per operation, O(k) per lookup', space: 'O(n)', reason: 'Each add, modify and cancel does a constant number of average-O(1) map and set operations; a lookup copies the k ids it returns. The maps hold one entry per active order plus one set per key used.' },
  },
  teaching: {
    statement: 'Design an OrderManagementSystem for a small trading desk. addOrder(id, type, price) places a new active order, where type is "buy" or "sell" and ids are never reused. modifyOrder(id, newPrice) changes the price of an active order. cancelOrder(id) withdraws an active order for good. getOrdersAtPrice(type, price) returns the ids of all active orders of that type at exactly that price, in any order. Here the input is a script of operations and the output is the answer of every get, each shown sorted.',
    inputFormat: 'ops: lines such as "add 3 buy 50", "modify 3 60", "cancel 3", "get buy 60".',
    outputFormat: 'One bracketed list of ids per get, in call order, ids sorted; "(no get calls)" if there are none.',
    intuition: 'A lookup asks by (type, price), but modify and cancel ask by id. Keep one index for each question: id → [type, price], and (type, price) → set of ids. Every change updates both, so every question is one map lookup.',
    bruteForce: 'One list of order records with an active flag; every modify, cancel and get scans it: O(n) per operation.',
    optimal: 'Two hash maps kept in step: O(1) average per add, modify and cancel, and O(k) per lookup that returns k ids.',
    edgeCases: ['A lookup at a price nobody ever used returns an empty list.', 'Modifying an order to the price it already has must keep it exactly once in the answer.', 'A cancelled order must vanish from lookups at its price.', 'A buy and a sell at the same price are different keys and must not mix.', 'Prices reach 10⁹ in the original, so an array indexed by price is not an option.'],
    mistakes: ['Forgetting to remove the id from the old price\'s set on modify, so it shows up at both prices.', 'Keying only by price and mixing buy and sell orders.', 'Returning the internal set itself, which callers could change.'],
    hints: ['Which question does each operation ask: "where is order 7?" or "who is at buy 50?"', 'What would make both questions a single lookup?'],
    interview: 'Clarify that ids are unique and modify/cancel always target active orders. Present the two-index design and say what each operation touches. Follow-ups: best price queries (keep a sorted structure or heap of prices per type) and thread safety.',
  },
  examples: [
    { name: 'Add, move, cancel, look up', raw: { ops: 'add 4 buy 30\nadd 9 buy 30\nadd 2 sell 30\nget buy 30\nmodify 9 45\nget buy 45\ncancel 4\nget buy 30\nget sell 70' }, why: 'Buy and sell at the same price stay apart; the modified order moves to 45; the cancelled one disappears; a never-used price gives an empty list.' },
    { name: 'Modify to the same price', raw: { ops: 'add 1 sell 12\nmodify 1 12\nget sell 12' }, why: 'The order leaves and re-enters the same group and must be listed once.' },
    { name: 'No lookups at all', raw: { ops: 'add 20 buy 100' }, why: 'The smallest script: one add and nothing to answer.' },
    { name: 'Everything cancelled', raw: { ops: 'add 5 buy 7\nadd 6 buy 7\ncancel 5\ncancel 6\nget buy 7' }, why: 'The group exists but is empty, so the answer is an empty list, not an error.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX_OPS);
    const lines: string[] = [];
    const active: number[] = [];
    let nextId = randInt(rand, 1, 5);
    const types = ['buy', 'sell'];
    for (let k = 0; k < n; k++) {
      const r = rand();
      const type = types[randInt(rand, 0, 1)] ?? 'buy';
      const price = S(randInt(rand, 1, rand() < 0.8 ? 4 : MAX_PRICE));
      if (active.length > 0 && r < 0.2) {
        lines.push(`modify ${S(active[randInt(rand, 0, active.length - 1)] ?? 1)} ${price}`);
      } else if (active.length > 0 && r < 0.35) {
        const [id] = active.splice(randInt(rand, 0, active.length - 1), 1);
        lines.push(`cancel ${S(id ?? 1)}`);
      } else if (r < 0.65 || nextId > MAX_ID) {
        lines.push(`get ${type} ${price}`);
      } else {
        active.push(nextId);
        lines.push(`add ${S(nextId)} ${type} ${price}`);
        nextId += randInt(rand, 1, 2);
      }
    }
    return { ops: lines.join('\n') };
  },
});
