import type { Parsed } from '../../../types.js';
import { N, S, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../../rest/kit.js';

type Threat = [number, number, number];

interface In {
  readonly threats: Threat[];
}

const MAX = 8;
const BIG = 1_000_000_000;

const header = solveNote(
  'returns the threats ordered by score 2 × severity + exploitability, highest first, ties broken by the smaller ID',
  'threats, a list of [ID, severity, exploitability] triples',
  'A plain function: the whole job is one ordering rule applied to a list.',
  'Triage queues: security findings, support tickets or bugs ranked by a weighted score.',
);

function parseThreats(raw: string | undefined, field: string): Parsed<Threat[]> {
  const text = (raw ?? '').trim();
  if (text === '') return err(field, 'Enter at least one threat as "ID severity exploitability", threats separated by semicolons.');
  const groups = text.split(/\s*;\s*/).filter((g) => g.length > 0);
  if (groups.length > MAX) return err(field, `${String(groups.length)} threats is over the limit of ${String(MAX)}.`);
  const out: Threat[] = [];
  const ids = new Set<number>();
  for (const g of groups) {
    const parts = g.split(/[\s,]+/).filter((p) => p.length > 0);
    if (parts.length !== 3) return err(field, `"${g}" should be three whole numbers: ID, severity, exploitability.`);
    if (!parts.every((p) => /^\d{1,10}$/.test(p))) return err(field, `"${g}" holds something that is not a positive whole number.`);
    const [id, sev, exp] = parts.map(Number) as [number, number, number];
    if (id < 1 || id > 1_000_000) return err(field, `ID ${S(id)} is outside 1 to 1000000.`);
    if (sev < 1 || sev > BIG) return err(field, `Severity ${S(sev)} is outside 1 to 1000000000.`);
    if (exp < 1 || exp > BIG) return err(field, `Exploitability ${S(exp)} is outside 1 to 1000000000.`);
    if (ids.has(id)) return err(field, `ID ${S(id)} appears twice; IDs must be unique.`);
    ids.add(id);
    out.push([id, sev, exp]);
  }
  return { ok: true, input: out };
}

export const sortThreats = problem<In, Threat[]>({
  id: 'sort-threats',
  title: 'Sort Threats',
  source: restCredit(1035, 'Sort Threats', [tufPage('sort-threats', 'Sort Threats')]),
  family: 'search-sort',
  catalogueIds: ['t1035'],
  fields: [{ name: 'threats', label: 'Threats', hint: `1 to ${String(MAX)} threats as "ID severity exploitability", separated by semicolons, e.g. 4 5 3; 2 1 9.` }],
  limits: `1–${String(MAX)} threats; IDs unique, 1 to 10⁶; severity and exploitability 1 to 10⁹. (The original allows 100,000 threats; ${String(MAX)} keeps every comparison visible.)`,
  parse(raw): Parsed<In> {
    const t = parseThreats(raw['threats'], 'threats');
    if (!t.ok) return t;
    return { ok: true, input: { threats: t.input } };
  },
  oracle({ threats }) {
    const byScore = new Map<number, Threat[]>();
    for (const t of threats) {
      const sc = t[1] * 2 + t[2];
      byScore.set(sc, [...(byScore.get(sc) ?? []), t]);
    }
    const scores = [...byScore.keys()].sort((x, y) => y - x);
    return scores.flatMap((sc) => (byScore.get(sc) ?? []).slice().sort((p, q) => p[0] - q[0]));
  },
  format: (o) => o.map((t) => `[${t.join(', ')}]`).join(' '),
  pic(v, input) {
    const list = Array.isArray(v['list']) ? (v['list'] as Threat[]) : Array.isArray(v['threats']) ? (v['threats'] as Threat[]) : input.threats;
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const j = typeof v['j'] === 'number' ? v['j'] : null;
    const best = typeof v['best'] === 'number' ? v['best'] : null;
    const cells = list.map((t) => [S(t[0]), S(t[1]), S(t[2]), S(2 * t[1] + t[2])]);
    const tones = list.map((_, r) => {
      const tone = r === best ? ('on' as const) : r === j ? ('on' as const) : i !== null && r < i ? ('done' as const) : ('plain' as const);
      return [tone, tone, tone, tone];
    });
    return gridViz(cells, { tones, rowLabels: list.map((_, r) => S(r)), colLabels: ['ID', 'sev', 'exp', 'score'], depsLabel: 'position in the list' });
  },
  brute: {
    name: 'Selection sort with the scoring rule',
    idea: 'For each position from the front, scan the rest of the list for the threat that should come next (highest score, then smallest ID) and swap it into place. Easy to check by hand, but it makes about n²/2 comparisons.',
    watch: ['list', 'i', 'best', 'j', 'sj', 'sb', 'tmp'],
    listing: `function solve({ threats }) {
  const list = threats.slice();
  for (let i = 0; i < list.length; i++) {
    let best = i;
    for (let j = i + 1; j < list.length; j++) {
      const sj = 2 * list[j][1] + list[j][2];
      const sb = 2 * list[best][1] + list[best][2];
      if (sj > sb || (sj === sb && list[j][0] < list[best][0])) {
        best = j;
      }
    }
    const tmp = list[i];
    list[i] = list[best];
    list[best] = tmp;
  }
  return list;
}`,
    notes: [
      header,
      N(2, 'Copies the list of threats.', 'The copy is rearranged; the caller\'s list stays as it was.', 'slice makes a shallow copy; the triples themselves are only moved.', 'Sorting the input in place is fine if the caller allows it.', 'Sorting without side effects.'),
      N(3, 'Chooses which position to fill next, front to back.', 'After pass i, positions 0..i hold the right threats in the right order.', 'i runs over every position.', 'Stopping at length - 1 also works; the last position fills itself.', 'The outer loop of selection sort.'),
      N(4, 'Assumes the threat already at i should come next.', 'It is the first candidate; the scan below may find a better one.', 'best holds an index, not a threat.', 'Storing the threat itself would make the swap harder.', 'Tracking the best index during a scan.'),
      N(5, 'Scans every threat after position i.', 'The one that should come next is somewhere in the unsorted part.', 'j runs from i + 1 to the end.', 'Scanning from 0 would look at threats already placed.', 'Finding the extreme of the unsorted part.'),
      N(6, 'Scores the threat at j.', 'The ordering rule uses 2 × severity + exploitability.', 'Severity is weighted twice; in JavaScript the numbers stay exact up to 2⁵³.', 'Storing every score once in a side list avoids recomputing it.', 'Turning a record into a sort key.'),
      N(7, 'Scores the current best candidate.', 'The two scores are compared next.', 'Same formula for list[best].', 'Keeping the best score in a variable saves this line.', 'Turning a record into a sort key.'),
      N(8, 'Checks whether j should come before the current best.', 'A higher score wins; on equal scores the smaller ID wins.', 'The first test compares scores, the second breaks ties by ID.', 'A comparator returning a number would fold both tests into one value.', 'Comparing by a primary key, then a tie-breaker.'),
      N(9, 'Makes j the new best candidate.', 'It should come earlier than every threat seen so far in this scan.', 'best takes the index j.', 'Swapping immediately would do more moves than one swap per pass.', 'Updating the best index.'),
      N(12, 'Holds the threat at position i aside.', 'Swapping two places needs a temporary.', 'tmp keeps the triple that is about to be overwritten.', 'Destructuring [a, b] = [b, a] swaps without a named temporary.', 'The classic three-step swap.'),
      N(13, 'Moves the best threat into position i.', 'Position i is now final.', 'Assigns list[best] to list[i].', 'Nothing simpler places it.', 'The classic three-step swap.'),
      N(14, 'Puts the old threat at i where the best one was.', 'Nothing is lost; it is still in the unsorted part.', 'Assigns tmp to list[best].', 'When best equals i this writes the same threat back, which is harmless.', 'The classic three-step swap.'),
      N(16, 'Returns the ordered list.', 'Every position was filled with the threat that belongs there.', 'list is the rearranged copy.', 'Returning only the IDs would be a different output.', 'The end of a selection sort.'),
    ],
    complexity: { time: 'O(n²)', space: 'O(n)', reason: 'Each of the n passes scans the rest of the list, about n²/2 comparisons in total; the copy holds n references.' },
  },
  optimal: {
    name: 'Built-in sort with a score comparator',
    idea: 'Hand the rule to the language\'s O(n log n) sort as a comparator: compare scores, highest first, and when they are equal compare IDs, smallest first. Since IDs are unique the order is fully defined.',
    watch: ['threats'],
    listing: `function solve({ threats }) {
  const score = (t) => 2 * t[1] + t[2];
  threats.sort((p, q) => score(q) - score(p) || p[0] - q[0]);
  return threats;
}`,
    notes: [
      header,
      N(2, 'Defines the score of one threat.', 'Writing the formula once keeps the comparator short and impossible to mistype twice.', 'An arrow function: twice the severity plus the exploitability.', 'Computing all scores into an array first avoids recomputing them inside the sort.', 'Naming a sort key.'),
      N(3, 'Sorts the threats with the ranking rule.', 'A comparison sort needs only "which of these two comes first", which the rule answers.', 'score(q) - score(p) puts higher scores first; when it is 0, || falls through to p[0] - q[0], smaller ID first.', 'In Java or C++ compare with Long.compare or a 64-bit type, since 3 × 10⁹ overflows int.', 'Multi-key sorting with a custom comparator.'),
      N(4, 'Returns the sorted list.', 'The sort rearranged it in place.', 'threats now holds the ranked order.', 'Returning a sorted copy would need slice first.', 'The end of a comparator sort.'),
    ],
    complexity: { time: 'O(n log n)', space: 'O(log n)', reason: 'A comparison sort makes O(n log n) comparisons, each O(1); sorting in place needs only the sort\'s own working memory.' },
  },
  teaching: {
    statement: 'Each threat is a triple [ID, severity, exploitability]. Its score is 2 × severity + exploitability. Return the threats ordered from the highest score to the lowest; when two scores are equal, the threat with the smaller ID comes first.',
    inputFormat: 'threats: triples of positive whole numbers; every ID is different.',
    outputFormat: 'The same triples, in ranked order.',
    intuition: 'This is plain sorting with a custom key. The key is the score (descending) and then the ID (ascending). Because IDs are unique, no two threats are ever tied completely, so the answer is unique.',
    bruteForce: 'Selection sort: repeatedly pick the threat that should come next and swap it forward: O(n²).',
    optimal: 'One call to the built-in sort with a two-key comparator: O(n log n).',
    edgeCases: ['A single threat: it is returned as it is.', 'Equal scores from different severities (such as 2·3 + 1 and 2·1 + 5): the ID decides.', 'Values near 10⁹: the score reaches 3 × 10⁹, past a 32-bit int.', 'Up to 100,000 threats in the original: O(n²) is too slow there.'],
    mistakes: ['Sorting by score ascending, or IDs descending, by flipping a sign.', 'Computing the score in a 32-bit int, which overflows for large values.', 'Breaking ties by severity instead of by ID.'],
    hints: ['What single number ranks a threat, before ties?', 'How does a comparator say "compare by this, and if equal, by that"?'],
    interview: 'State the two keys and their directions out loud, mention overflow of 2·sev + exp in fixed-size integers, and use the library sort with a comparator rather than writing a sort by hand.',
  },
  examples: [
    { name: 'Ties broken by ID', raw: { threats: '4 5 3; 2 1 9; 7 3 5; 1 4 4' }, why: 'Scores 13, 11, 11, 12: ID 2 and ID 7 tie on 11, so 2 comes first.' },
    { name: 'A single, huge threat', raw: { threats: '10 1000000000 1000000000' }, why: 'One threat, with a score of 3 × 10⁹ that would overflow a 32-bit int.' },
    { name: 'All scores equal', raw: { threats: '9 1 4; 3 2 2; 5 1 4' }, why: 'Every score is 6, so the order is by ID alone: 3, 5, 9.' },
    { name: 'Reverse order', raw: { threats: '1 1 1; 2 2 2; 3 3 3' }, why: 'Higher IDs have higher scores here, so the list comes out reversed.' },
  ],
  generate(rand) {
    const n = rand() < 0.2 ? 1 : randInt(rand, 1, MAX);
    const small = rand() < 0.6;
    const ids = new Set<number>();
    while (ids.size < n) ids.add(small ? randInt(rand, 1, 20) : randInt(rand, 1, 1_000_000));
    const v = (): number => (small ? randInt(rand, 1, 5) : randInt(rand, 1, BIG));
    return { threats: [...ids].map((id) => `${S(id)} ${S(v())} ${S(v())}`).join('; ') };
  },
});
