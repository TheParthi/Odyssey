import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly transactions: number[][];
}

const MAX_T = 6;
const MAX_PERSON = 5;

/** Transactions written as "from to amount" triples separated by semicolons or new lines. */
function parseTransactions(raw: string | undefined): Parsed<number[][]> {
  const parts = (raw ?? '').split(/[;\n]/).map((p) => p.trim()).filter((p) => p.length > 0);
  if (parts.length === 0) return err('transactions', 'Enter at least one transaction as "from to amount", e.g. 0 1 25.');
  if (parts.length > MAX_T) return err('transactions', `${S(parts.length)} transactions is over the limit of ${S(MAX_T)}.`);
  const out: number[][] = [];
  for (const [i, p] of parts.entries()) {
    const nums = p.split(/[\s,]+/);
    if (nums.length !== 3 || !nums.every((x) => /^\d+$/.test(x))) return err('transactions', `Transaction ${S(i + 1)} ("${p}") must be three whole numbers: from, to, amount.`);
    const [from, to, amount] = nums.map(Number) as [number, number, number];
    if (from > MAX_PERSON || to > MAX_PERSON) return err('transactions', `Transaction ${S(i + 1)}: people are numbered 0 to ${S(MAX_PERSON)}.`);
    if (from === to) return err('transactions', `Transaction ${S(i + 1)}: a person cannot pay themselves.`);
    if (amount < 1 || amount > 100) return err('transactions', `Transaction ${S(i + 1)}: the amount must be from 1 to 100.`);
    out.push([from, to, amount]);
  }
  return { ok: true, input: out };
}

/** Reference: the most disjoint zero-sum groups, by trying every group that holds the first person left. */
function fewestPayments(transactions: number[][]): number {
  const bal = new Map<number, number>();
  for (const [f, t, a] of transactions) {
    bal.set(f ?? 0, (bal.get(f ?? 0) ?? 0) + (a ?? 0));
    bal.set(t ?? 0, (bal.get(t ?? 0) ?? 0) - (a ?? 0));
  }
  const d = [...bal.values()].filter((x) => x !== 0);
  const memo = new Map<number, number>();
  const groups = (left: number): number => {
    if (left === 0) return 0;
    const hit = memo.get(left);
    if (hit !== undefined) return hit;
    const first = left & -left;
    let best = 0;
    for (let sub = left; sub > 0; sub = (sub - 1) & left) {
      if ((sub & first) === 0) continue;
      let total = 0;
      for (let b = 0; b < d.length; b++) if (sub & (1 << b)) total += d[b] ?? 0;
      if (total === 0) best = Math.max(best, 1 + groups(left ^ sub));
    }
    memo.set(left, best);
    return best;
  };
  return d.length - groups((1 << d.length) - 1);
}

const header = solveNote(
  'returns the fewest payments that settle every debt created by the transactions',
  'transactions (a list of [from, to, amount])',
  'A plain function; only the net balance of each person matters, so it is computed first.',
  'Settling shared expenses in a group with as few transfers as possible.',
);

export const optimalAccountBalancing = problem<In, number>({
  id: 'optimal-account-balancing',
  title: 'Optimal Account Balancing',
  source: restCredit(302, 'Optimal Account Balancing', [tufPage('optimal-account-balancing', 'Optimal Account Balancing'), doocs(465, 'Optimal Account Balancing'), leetcode('optimal-account-balancing', 465, 'Optimal Account Balancing')]),
  family: 'recursion',
  catalogueIds: ['t0302'],
  fields: [
    {
      name: 'transactions',
      label: 'Transactions',
      hint: `"from to amount" triples separated by semicolons, e.g. 0 1 25; 2 0 10. Person from paid amount to person to. 1 to ${S(MAX_T)} of them, people 0–${S(MAX_PERSON)}, amounts 1–100.`,
    },
  ],
  limits: `1–${S(MAX_T)} transactions, people numbered 0–${S(MAX_PERSON)}, amounts 1–100, nobody pays themselves. (The original allows 8 transactions among people 0–11; six people keep the subset table at 64 entries.)`,
  parse(raw): Parsed<In> {
    const t = parseTransactions(raw['transactions']);
    if (!t.ok) return t;
    return { ok: true, input: { transactions: t.input } };
  },
  oracle({ transactions }) {
    return fewestPayments(transactions);
  },
  format: (o) => S(o),
  pic(v) {
    const debts = Array.isArray(v['debts']) ? (v['debts'] as number[]) : Array.isArray(v['bal']) ? (v['bal'] as number[]).slice(0, MAX_PERSON + 1) : [];
    const marks: Record<string, number> = {};
    for (const name of ['start', 'j', 'low', 'i']) {
      const x = v[name];
      if (typeof x === 'number' && x >= 0 && x < debts.length) marks[name] = x;
    }
    if (!Array.isArray(v['debts'])) {
      for (const name of ['from', 'to']) {
        const x = v[name];
        if (typeof x === 'number') marks[name] = x;
      }
    }
    const mask = typeof v['mask'] === 'number' ? v['mask'] : 0;
    const inMask = debts.flatMap((_, b) => ((mask >> b) & 1 ? [b] : []));
    return arrayViz(debts, { marks, highlight: inMask.length > 0 ? inMask : Object.values(marks) });
  },
  brute: {
    name: 'Settle one person at a time, trying every partner',
    idea: 'Reduce the transactions to each person\'s net balance and drop the zeros. Take the first unsettled person and try every later person of the opposite sign: one payment moves the whole balance onto that partner, then recurse on the rest and undo. The fewest payments over all choices is the answer.',
    watch: ['bal', 'from', 'to', 'amount', 'debts', 'start', 'j', 'best'],
    listing: `function solve({ transactions }) {
  const bal = new Array(12).fill(0);
  for (const [from, to, amount] of transactions) {
    bal[from] += amount;
    bal[to] -= amount;
  }
  const debts = bal.filter((x) => x !== 0);
  function settle(start) {
    let best = Infinity;
    while (start < debts.length && debts[start] === 0) {
      start++;
    }
    if (start === debts.length) {
      return 0;
    }
    for (let j = start + 1; j < debts.length; j++) {
      if (debts[j] * debts[start] < 0) {
        debts[j] += debts[start];
        best = Math.min(best, 1 + settle(start + 1));
        debts[j] -= debts[start];
      }
    }
    return best;
  }
  return settle(0);
}`,
    notes: [
      header,
      N(2, 'Creates a balance of 0 for each of the 12 possible people.', 'Who paid whom no longer matters once each person\'s net amount is known.', 'An array indexed by person number, all zeros.', 'A Map would also work and would not need the 12.', 'Netting out many transfers.'),
      N(3, 'Visits each transaction, unpacked into from, to and amount.', 'Every transfer changes two balances.', 'for…of with array destructuring.', 'An index loop with t[0], t[1], t[2] is the same, less readable.', 'Reading a list of triples.'),
      N(4, 'Adds the amount to the payer\'s balance.', 'The payer is now owed that much: a positive balance means "should receive".', 'bal[from] grows.', 'The opposite sign convention works equally well if used consistently.', 'Recording credit.'),
      N(5, 'Subtracts the amount from the receiver\'s balance.', 'The receiver now owes it: a negative balance means "should pay".', 'bal[to] shrinks.', 'Forgetting this side would make the balances not add up to zero.', 'Recording a debt in a balance sheet.'),
      N(7, 'Keeps only the people whose balance is not zero.', 'Settled people never need a payment, so they are left out.', 'filter drops the zeros; the order of the rest is kept.', 'Keeping zeros would only add useless choices.', 'Reducing a problem to the parts that matter.'),
      N(8, 'Declares settle(start): fewest payments to clear debts from position start on.', 'Everyone before start is already settled.', 'Each call settles one person and calls itself for the rest.', 'An explicit stack would hide the choose–recurse–undo shape.', 'Backtracking over choices.'),
      N(9, 'Starts best at Infinity.', 'Any real way of settling is smaller, so the first one found replaces it.', 'Declared before the search below.', 'Starting at a large number like 99 works if it is surely too big.', 'A running minimum with a sentinel.'),
      N(10, 'Skips people who are already settled.', 'A zero balance needs no payment.', 'Moves start right while the balance there is 0.', 'Checking inside the for loop instead would branch on settled people.', 'Skipping finished items in a search.'),
      N(11, 'Moves start one person to the right.', 'That person\'s balance became zero through an earlier payment.', 'start grows by one.', 'Removing settled people from the array would need copying.', 'Advancing past a settled item.'),
      N(13, 'Checks whether everyone is settled.', 'Then no more payments are needed.', 'start ran past the last person.', 'Testing every balance for zero does the same, more slowly.', 'The base case of the search.'),
      N(14, 'Reports zero more payments.', 'Nothing is left to settle.', 'Returns 0 to the caller, which adds its own payment.', 'Returning best (Infinity) here would be wrong.', 'The base value of a count.'),
      N(16, 'Tries every later person j as the partner of start.', 'Any of them could receive start\'s whole balance in one payment.', 'j runs from start + 1 to the end.', 'Trying earlier people is pointless: they are settled.', 'Enumerating choices for one decision.'),
      N(17, 'Checks that j\'s balance has the opposite sign.', 'Paying between two people who both owe (or are both owed) never helps.', 'A negative product means opposite signs.', 'Allowing same-sign partners gives the same answer with far more branches.', 'Pruning useless choices.'),
      N(18, 'Moves start\'s whole balance onto j with one payment.', 'start is now settled; j carries what is left.', 'debts[j] += debts[start].', 'Paying only part would leave start unsettled and need another payment.', 'The choose step of backtracking.'),
      N(19, 'Counts this payment plus the best way to settle the rest.', 'The fewest payments over every partner choice is the answer for start.', '1 + settle(start + 1), kept if smaller than best.', 'Stopping at the first full settlement would miss shorter ones.', 'Taking the minimum over branches.'),
      N(20, 'Undoes the payment.', 'The next partner must be tried on the original balances.', 'debts[j] -= debts[start].', 'Copying the array for each branch would also work, with more memory.', 'The undo step of backtracking.'),
      N(23, 'Returns the fewest payments found from start on.', 'The caller adds its own payment to this.', 'best was lowered by each successful branch.', 'There is always a partner of opposite sign, so best is finite.', 'Returning the result of a search level.'),
      N(25, 'Settles everyone, starting from the first person.', 'This is the whole answer.', 'One call to settle(0).', 'Nothing else needs preparing.', 'Starting a recursion.'),
    ],
    complexity: { time: 'O(m!)', space: 'O(m)', reason: 'm is the number of people with a non-zero balance. The first person has up to m - 1 partner choices, the next up to m - 2, and so on; the recursion is at most m deep.' },
  },
  optimal: {
    name: 'Most zero-sum groups, by a table over subsets',
    idea: 'A group of k people whose balances add up to zero can always be settled with k - 1 payments, and never fewer. So the answer is m minus the largest number of separate zero-sum groups the m people can be split into. groups[mask] = the most zero-sum groups packed inside the set mask: take the best over dropping one person, and add one when mask itself sums to zero.',
    watch: ['bal', 'from', 'to', 'amount', 'debts', 'm', 'full', 'mask', 'low', 'i', 'sum', 'groups'],
    listing: `function solve({ transactions }) {
  const bal = new Array(12).fill(0);
  for (const [from, to, amount] of transactions) {
    bal[from] += amount;
    bal[to] -= amount;
  }
  const debts = bal.filter((x) => x !== 0);
  const m = debts.length;
  const full = (1 << m) - 1;
  const sum = new Array(full + 1).fill(0);
  const groups = new Array(full + 1).fill(0);
  let low = 0;
  for (let mask = 1; mask <= full; mask++) {
    low = 31 - Math.clz32(mask & -mask);
    sum[mask] = sum[mask ^ (1 << low)] + debts[low];
    for (let i = 0; i < m; i++) {
      if ((mask >> i) & 1) {
        groups[mask] = Math.max(groups[mask], groups[mask ^ (1 << i)]);
      }
    }
    if (sum[mask] === 0) {
      groups[mask] += 1;
    }
  }
  return m - groups[full];
}`,
    notes: [
      header,
      N(2, 'Creates a balance of 0 for each of the 12 possible people.', 'Only each person\'s net amount matters for settling.', 'An array indexed by person number.', 'A Map would also work.', 'Netting out many transfers.'),
      N(3, 'Visits each transaction, unpacked into from, to and amount.', 'Every transfer changes two balances.', 'for…of with array destructuring.', 'An index loop over t[0], t[1], t[2] is the same.', 'Reading a list of triples.'),
      N(4, 'Adds the amount to the payer\'s balance.', 'A positive balance means "should receive".', 'bal[from] grows.', 'The opposite sign convention works if used consistently.', 'Recording credit.'),
      N(5, 'Subtracts the amount from the receiver\'s balance.', 'A negative balance means "should pay".', 'bal[to] shrinks.', 'Leaving this out breaks the zero total.', 'Recording a debt in a balance sheet.'),
      N(7, 'Keeps only the people whose balance is not zero.', 'Settled people need no payment and would double the table size each.', 'filter drops the zeros.', 'Keeping them would give the same answer with a bigger table.', 'Reducing the problem.'),
      N(8, 'Counts the unsettled people, m.', 'Each is one bit of a subset mask.', 'The length of debts.', 'Reading debts.length everywhere works too.', 'Sizing a subset table.'),
      N(9, 'Builds full, the mask with all m people in it.', 'Its entry in the table is the final answer\'s ingredient.', '(1 << m) - 1 has the lowest m bits set.', 'Math.pow(2, m) - 1 gives the same number.', 'The "everyone" subset.'),
      N(10, 'Creates sum, the total balance of every subset.', 'A subset can be one settled group only if its total is zero.', 'One entry per mask, all 0 at first; sum[0] = 0 is the empty set.', 'Adding up each subset from scratch costs m per subset.', 'A table over subsets.'),
      N(11, 'Creates groups, the most zero-sum groups inside each subset.', 'The answer is m - groups[full].', 'One entry per mask, all 0 at first.', 'A recursive version with memo would fill the same table.', 'Bitmask dynamic programming.'),
      N(12, 'Declares low, the lowest person in the current mask.', 'sum[mask] is built from the mask without that person.', 'Set at the top of each pass.', 'Any member would do; the lowest is easy to find.', 'A working index.'),
      N(13, 'Visits every non-empty subset in increasing order.', 'Every smaller subset a mask depends on has a smaller number, so it is ready.', 'mask runs from 1 to full.', 'Going in decreasing order would read entries not yet filled.', 'Filling a subset table bottom-up.'),
      N(14, 'Finds the lowest member of mask.', 'Removing one member gives an already-computed subset.', 'mask & -mask keeps the lowest set bit; 31 - clz32 turns it into its position.', 'A loop testing bits from 0 up does the same in more steps.', 'Lowest set bit tricks.'),
      N(15, 'Computes the subset\'s total balance.', 'It is the smaller subset\'s total plus this person\'s balance.', 'sum[mask without low] + debts[low].', 'Summing every member again would cost m per subset.', 'Incremental subset sums.'),
      N(16, 'Tries removing each person i.', 'The best packing of mask contains the best packing of some mask minus one person.', 'i runs over all m positions.', 'Only members matter; the next line checks membership.', 'Transitions of a subset DP.'),
      N(17, 'Checks whether person i is in mask.', 'Only a member can be removed.', 'Shift mask right by i and look at the last bit.', 'mask & (1 << i) works too.', 'Testing whether a bit of a mask is set.'),
      N(18, 'Keeps the best group count among the subsets one person smaller.', 'Groups inside a smaller set are still groups inside this one.', 'Math.max with groups of mask without i.', 'Trying every sub-subset would be slower (3^m in all).', 'Taking a maximum over transitions.'),
      N(21, 'Checks whether mask\'s total is zero.', 'Then the people in mask can close one more group among themselves.', 'Reads the subset total from the table.', 'Checking only full would miss the smaller groups.', 'Spotting a complete group.'),
      N(22, 'Counts one more group.', 'The best packing of a smaller set, plus the zero-sum remainder that completes mask, is one group more.', 'groups[mask] grows by one.', 'Adding it before the max would double-count.', 'Closing a group.'),
      N(25, 'Returns m minus the most zero-sum groups.', 'Each group of size s needs s - 1 payments, so the total is m minus the number of groups.', 'Reads groups[full].', 'Returning m - 1 (one big group) is only right when no smaller groups exist.', 'Turning a packing count into a payment count.'),
    ],
    complexity: { time: 'O(2^m·m)', space: 'O(2^m)', reason: 'm is the number of people with a non-zero balance (at most 12 in the original). Each of the 2^m subsets tries m removals; two tables of 2^m entries are stored.' },
  },
  teaching: {
    statement: 'A group of friends recorded who paid money to whom: each transaction [from, to, amount] means person from paid amount to person to, so to now owes it back. Find the smallest number of payments that leaves everyone even. Any person may pay any other person any amount.',
    inputFormat: 'transactions: a list of triples from, to, amount (people are numbered; amounts are positive whole numbers).',
    outputFormat: 'One whole number: the fewest payments needed so that nobody owes anything (0 if already even).',
    intuition: 'Only net balances matter, so the transactions collapse to one number per person, adding up to zero. Any set of people whose balances add up to zero can settle among themselves with one payment fewer than its size, and that is the best possible. So split the people into as many zero-sum groups as possible.',
    bruteForce: 'Settle the first unsettled person by moving the whole balance to each opposite-sign partner in turn, recurse, undo, and keep the fewest payments: O(m!) time.',
    optimal: 'Count the most zero-sum groups with a table over subsets: groups[mask] = max over one person dropped, plus one if mask sums to zero. Answer m - groups[all]. O(2^m·m) time, O(2^m) memory.',
    edgeCases: ['A single transaction: two people with opposite balances, one payment.', 'Transactions that cancel out (0 pays 1 ten, 1 pays 0 ten): everyone is even, so 0 payments.', 'A chain 0 → 1 → 2 of equal amounts: person 1 is even, one payment settles 0 and 2.', 'Two separate pairs that cancel each other: two groups, two payments, not three.'],
    mistakes: ['Counting the transactions instead of working from net balances.', 'Answering (number of non-zero people) - 1 without looking for smaller zero-sum groups.', 'Forgetting to undo the payment when backtracking, so later branches see wrong balances.', 'Keeping people with zero balance, which blows up the search.'],
    hints: ['Does it matter who paid whom, or only how much each person is up or down overall?', 'If three people\'s balances add up to zero, how many payments do they need among themselves?'],
    interview: 'Start by reducing to net balances; say why a zero-sum group of size s needs exactly s - 1 payments. Present the backtracking settle-one-person search, then the subset DP for the maximum number of zero-sum groups. Mention the limits (at most 12 people) that make 2^m feasible.',
  },
  examples: [
    { name: 'Two groups beat one big group', raw: { transactions: '0 1 10; 2 4 5; 3 4 7; 3 5 8' }, why: 'Balances +10, -10 form one group and +5, +15, -12, -8 another; six people in two groups need 6 - 2 = 4 payments, not 5.' },
    { name: 'Chain of equal payments', raw: { transactions: '0 1 40; 1 2 40' }, why: 'Person 1 passes the money on and ends even; one payment from 2 to 0 settles it.' },
    { name: 'Single transaction', raw: { transactions: '3 5 7' }, why: 'The smallest input: one debt, one payment.' },
    { name: 'Already even', raw: { transactions: '2 4 12; 4 2 12' }, why: 'The two transfers cancel, every balance is zero and no payment is needed.' },
    { name: 'Three in one group', raw: { transactions: '0 1 10; 0 2 20; 3 0 25' }, why: 'Balances +5, -10, -20, +25 cannot be split into two zero-sum pairs, so three payments are needed.' },
  ],
  generate(rand) {
    const t = randInt(rand, 1, MAX_T);
    const people = randInt(rand, 2, rand() < 0.6 ? 4 : MAX_PERSON + 1);
    const amounts = rand() < 0.5 ? [5, 10, 15, 20] : [1, 2, 3, 7, 12, 40, 100];
    const rows: string[] = [];
    for (let k = 0; k < t; k++) {
      const from = randInt(rand, 0, people - 1);
      const to = (from + randInt(rand, 1, people - 1)) % people;
      rows.push(`${S(from)} ${S(to)} ${S(amounts[randInt(rand, 0, amounts.length - 1)] ?? 1)}`);
    }
    return { transactions: rows.join('; ') };
  },
});
