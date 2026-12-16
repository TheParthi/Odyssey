import type { Parsed } from '../../../types.js';
import { N, S, gridViz, intValue, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

interface In {
  readonly status: number;
}

const TITLE = 'Can an Order be Cancelled';
const NAMES = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];

const header = solveNote(
  'returns true when an order in the given status may still be cancelled, and false otherwise',
  'status, a code from 0 to 4 standing for one stage of the order',
  'A plain function on one small code: the answer depends on the stage alone.',
  'Order, ticket or booking systems where an action is allowed only in early stages.',
);

export const canAnOrderBeCancelled = problem<In, boolean>({
  id: 'can-an-order-be-cancelled',
  title: TITLE,
  source: restCredit(1454, TITLE, [tufPage('can-an-order-be-cancelled', TITLE)]),
  family: 'math',
  catalogueIds: ['t1454'],
  fields: [{ name: 'status', label: 'Status code', hint: '0 Placed, 1 Packed, 2 Shipped, 3 Delivered, 4 Cancelled.' }],
  limits: 'One whole number from 0 to 4, the same range as the original (each code is one order stage).',
  parse(raw): Parsed<In> {
    const s = intValue(raw['status'], 'status', 0, 4);
    if (!s.ok) return s;
    return { ok: true, input: { status: s.input } };
  },
  oracle({ status }) {
    return [2, 3, 4].indexOf(status) === -1;
  },
  format: (o) => String(o),
  pic(v, input) {
    const rows: string[][] = NAMES.map((name, k) => [S(k), name, k <= 1 ? 'yes' : 'no']);
    const name = typeof v['name'] === 'string' ? v['name'] : '';
    return gridViz(rows, {
      rowLabels: rows.map((_, k) => `code ${S(k)}`),
      colLabels: ['code', 'stage', 'may cancel'],
      tones: rows.map((r, k) => r.map(() => (k === input.status ? ('on' as const) : name !== '' && NAMES[k] === name ? ('on' as const) : ('plain' as const)))),
      current: [input.status, 1],
      depsLabel: 'the five order stages; the given status is highlighted',
    });
  },
  brute: {
    name: 'Turn the code into a stage name, then test each allowed name',
    idea: 'Look the code up in a list of stage names, the way an enum maps numbers to labels. Then compare the name with each of the two stages that allow cancelling, Placed and Packed. Any other name means the order has gone too far.',
    watch: ['names', 'name'],
    listing: `function solve({ status }) {
  const names = ['Placed', 'Packed', 'Shipped', 'Delivered', 'Cancelled'];
  const name = names[status];
  if (name === 'Placed') {
    return true;
  }
  if (name === 'Packed') {
    return true;
  }
  return false;
}`,
    notes: [
      header,
      N(2, 'Lists the five stage names in code order.', 'The code is only a number; names make each comparison readable.', 'Index k of the array holds the name of code k.', 'An object or a real enum type would work the same way.', 'Mapping small integer codes to labels, as an enum does.'),
      N(3, 'Looks up the stage name for the given code.', 'The later tests compare names, not raw numbers.', 'Indexes names with status, which is 0 to 4.', 'Comparing numbers directly skips this lookup; that is the optimal version.', 'Decoding an enum value read from input.'),
      N(4, 'Checks whether the order is still only placed.', 'A placed order has not been prepared yet, so it may be cancelled.', 'Compares the name with the text Placed.', 'A switch statement over the names would express the same test.', 'Allow-listing the states in which an action is legal.'),
      N(5, 'Answers true for a placed order.', 'Nothing has happened to the order that would block cancelling.', 'Returns at once, so later tests are skipped.', 'Storing the answer in a variable and returning at the end also works.', 'Early return once the answer is known.'),
      N(7, 'Checks whether the order is packed but not shipped.', 'Packing is the last stage before the parcel leaves.', 'Compares the name with the text Packed.', 'Merging both tests with || gives one shorter condition.', 'The second allowed state in an allow-list.'),
      N(8, 'Answers true for a packed order.', 'The parcel is still in the warehouse, so it can be held back.', 'Returns at once from solve.', 'Same early return as for the placed stage above.', 'Early return once a match is found.'),
      N(10, 'Answers false for every other stage.', 'Shipped, delivered and already cancelled orders cannot be cancelled.', 'Reached only when neither allowed name matched.', 'Listing the three blocked names instead would need more tests.', 'The default branch after an allow-list check.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'One lookup and at most two string comparisons, whatever the code is.' },
  },
  optimal: {
    name: 'Compare the code with the last allowed stage',
    idea: 'The stages are numbered in the order an order moves through them, and the two allowed ones come first. So an order may be cancelled exactly when its code is at most 1, the code of Packed. One comparison gives the answer.',
    watch: ['allowed'],
    listing: `function solve({ status }) {
  const allowed = status <= 1;
  return allowed;
}`,
    notes: [
      header,
      N(2, 'Decides whether the code is Placed (0) or Packed (1).', 'Stages are numbered in time order and only the first two allow cancelling.', 'One comparison of status with 1 gives true or false.', 'This relies on the numbering; the name-based test survives a renumbering.', 'Range checks on ordered enum values.'),
      N(3, 'Returns the decision.', 'The comparison already holds the whole answer.', 'Hands back the boolean stored in allowed.', 'Returning status <= 1 directly would skip the variable.', 'Returning a computed flag from a predicate.'),
    ],
    complexity: { time: 'O(1)', space: 'O(1)', reason: 'A single comparison of the code with 1 and no extra storage.' },
  },
  teaching: {
    statement: 'An order moves through five stages, given as codes: 0 Placed, 1 Packed, 2 Shipped, 3 Delivered and 4 Cancelled. Given the current code, say whether the customer may still cancel the order. Cancelling is allowed only before the order ships.',
    inputFormat: 'status: one whole number from 0 to 4.',
    outputFormat: 'true if the order may be cancelled, otherwise false.',
    intuition: 'Only the two earliest stages allow cancelling. Because the codes follow the order of the stages, "early enough" is the same as "code at most 1".',
    bruteForce: 'Map the code to its stage name and compare it with Placed and with Packed: constant work.',
    optimal: 'Return whether status <= 1: one comparison.',
    edgeCases: ['status 0 (Placed), the earliest stage: true.', 'status 4 (already Cancelled): false, an order cannot be cancelled twice.', 'status 1 (Packed), the last stage that still allows it: true.'],
    mistakes: ['Writing status < 1, which wrongly blocks packed orders.', 'Allowing an already cancelled order to be cancelled again.', 'Testing only "not delivered" and so letting shipped orders through.'],
    hints: ['Which stages come before the parcel leaves the warehouse?', 'The codes are in time order: can one comparison separate the early stages?'],
    interview: 'A warm-up about enums. Mention that status <= 1 depends on the numbering staying in time order, and that naming the allowed states is safer if stages are added later.',
  },
  examples: [
    { name: 'Placed', raw: { status: '0' }, why: 'The earliest stage: the order may be cancelled.' },
    { name: 'Packed', raw: { status: '1' }, why: 'Still in the warehouse; the last stage that allows cancelling.' },
    { name: 'Shipped', raw: { status: '2' }, why: 'Already on its way, so cancelling is refused.' },
    { name: 'Already cancelled', raw: { status: '4' }, why: 'An order that is cancelled cannot be cancelled again.' },
  ],
  generate(rand) {
    return { status: S(randInt(rand, 0, 4)) };
  },
});
