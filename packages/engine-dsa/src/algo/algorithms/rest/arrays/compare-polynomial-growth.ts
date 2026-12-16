import type { Parsed, Viz } from '../../../types.js';
import { N, S, arrayViz, err, gridViz, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

type Term = [number, number];

interface In {
  readonly f: Term[];
  readonly g: Term[];
}

type Out = [boolean, boolean, boolean];

const MAX_TERMS = 6;
const MAX_COEF = 99;
const MAX_EXP = 15;
const INT = /^\d+$/;

const header = solveNote(
  'returns whether f is O(g), whether f is Ω(g) and whether f is Θ(g), in that order',
  'f and g, each a list of [coefficient, exponent] terms',
  'A plain function fits: both term lists are only read, and three yes/no answers come back.',
  'Comparing the growth of two running-time formulas, the everyday use of big-O notation.',
);

function parseTerms(raw: string | undefined, field: string): Parsed<Term[]> {
  const parts = (raw ?? '')
    .split(/[\n;]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (parts.length === 0) return err(field, 'Enter at least one term as "coefficient exponent", terms separated by ; or new lines.');
  if (parts.length > MAX_TERMS) return err(field, `${String(parts.length)} terms is over the limit of ${String(MAX_TERMS)}.`);
  const terms: Term[] = [];
  for (const part of parts) {
    const t = part.split(/[\s,]+/).filter((x) => x.length > 0);
    if (t.length !== 2) return err(field, `"${part}" should be two whole numbers: coefficient and exponent.`);
    const [cs, es] = t as [string, string];
    if (!INT.test(cs) || !INT.test(es)) return err(field, `"${part}" should be two whole numbers (0 or more): coefficient and exponent.`);
    const c = Number(cs);
    const e = Number(es);
    if (c > MAX_COEF) return err(field, `Coefficient ${cs} is outside 0 to ${String(MAX_COEF)}.`);
    if (e > MAX_EXP) return err(field, `Exponent ${es} is outside 0 to ${String(MAX_EXP)}.`);
    terms.push([c, e]);
  }
  if (!terms.some(([c]) => c > 0)) return err(field, 'At least one term needs a coefficient above 0, so the polynomial is not zero.');
  return { ok: true, input: terms };
}

function termText([c, e]: Term): string {
  return e === 0 ? S(c) : e === 1 ? `${S(c)}n` : `${S(c)}n^${S(e)}`;
}

/** Both polynomials as rows of terms; the term being read is lit, zero terms are muted. */
function terms(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const width = Math.max(input.f.length, input.g.length);
  const cur: Record<string, number | null> = {
    f: typeof v['i'] === 'number' && v['i'] < input.f.length ? v['i'] : null,
    g: typeof v['j'] === 'number' && v['j'] < input.g.length ? v['j'] : null,
  };
  const deg: Record<string, unknown> = { f: v['df'], g: v['dg'] };
  const rows = [
    ['f', input.f],
    ['g', input.g],
  ] as const;
  const cells = rows.map(([, p]) =>
    Array.from({ length: width }, (_, k) => {
      const t = p[k];
      return t === undefined ? '' : termText(t);
    }),
  );
  const tones = rows.map(([name, p]) =>
    Array.from({ length: width }, (_, k) => {
      const t = p[k];
      if (t === undefined) return 'plain' as const;
      if (cur[name] === k) return 'on' as const;
      if (t[0] === 0) return 'muted' as const;
      if (t[1] === deg[name]) return 'done' as const;
      return 'plain' as const;
    }),
  );
  return gridViz(cells, { tones, rowLabels: ['f', 'g'], colLabels: Array.from({ length: width }, (_, k) => `term ${S(k)}`), depsLabel: 'leading term so far' });
}

export const comparePolynomialGrowth = problem<In, Out>({
  id: 'compare-polynomial-growth',
  title: 'Compare Polynomial Growth',
  source: restCredit(1467, 'Compare Polynomial Growth', [tufPage('compare-polynomial-growth', 'Compare Polynomial Growth')]),
  family: 'math',
  catalogueIds: ['t1467'],
  fields: [
    { name: 'f', label: 'Polynomial f', hint: 'Terms as "coefficient exponent", separated by ; or new lines, e.g. "3 2; 1 0" is 3n² + 1. 1 to 6 terms, coefficients 0–99, exponents 0–15, at least one coefficient above 0.', multiline: true },
    { name: 'g', label: 'Polynomial g', hint: 'Same format as f.', multiline: true },
  ],
  limits: '1–6 terms per polynomial; coefficients 0–99, exponents 0–15; each polynomial has a coefficient above 0; exponents may repeat. (The original allows 100,000 terms with coefficients and exponents up to 10^9; small exponents keep the coefficient table drawable.)',
  parse(raw): Parsed<In> {
    const f = parseTerms(raw['f'], 'f');
    if (!f.ok) return f;
    const g = parseTerms(raw['g'], 'g');
    if (!g.ok) return g;
    return { ok: true, input: { f: f.input, g: g.input } };
  },
  oracle({ f, g }) {
    const lead = (p: Term[]): number => [...p].sort((a, b) => b[1] - a[1]).find(([c]) => c > 0)?.[1] ?? 0;
    const a = lead(f);
    const b = lead(g);
    return [a <= b, a >= b, a === b];
  },
  format: (o) => o.map((x) => (x ? 'YES' : 'NO')).join(' '),
  pic: terms,
  brute: {
    name: 'Build each polynomial\'s full coefficient table',
    idea: 'Write each polynomial out densely: an array indexed by exponent, adding up the coefficients of repeated exponents. Then walk down from the top exponent until a non-zero coefficient appears; that is the degree. Correct, but the table has one slot per possible exponent, which is hopeless when exponents reach 10^9.',
    watch: ['top', 'cf', 'cg', 'i', 'j', 'df', 'dg'],
    pic(v, input, line) {
      const useG = (line >= 8 && line <= 10) || line >= 15;
      const table = useG ? v['cg'] : v['cf'];
      if (!Array.isArray(table)) return terms(v, input);
      const d = useG ? v['dg'] : v['df'];
      const marks: Record<string, number> = {};
      if (typeof d === 'number' && d >= 0 && d < table.length) marks['deg'] = d;
      const p = useG ? input.g : input.f;
      const k = useG ? v['j'] : v['i'];
      const term = typeof k === 'number' ? p[k] : undefined;
      if (term !== undefined) marks['exp'] = term[1];
      return arrayViz(table as number[], { marks, highlight: Object.values(marks) });
    },
    listing: `function solve({ f, g }) {
  const top = Math.max(...f.map((t) => t[1]), ...g.map((t) => t[1]));
  const cf = new Array(top + 1).fill(0);
  const cg = new Array(top + 1).fill(0);
  for (let i = 0; i < f.length; i++) {
    cf[f[i][1]] += f[i][0];
  }
  for (let j = 0; j < g.length; j++) {
    cg[g[j][1]] += g[j][0];
  }
  let df = top;
  while (cf[df] === 0) {
    df--;
  }
  let dg = top;
  while (cg[dg] === 0) {
    dg--;
  }
  return [df <= dg, df >= dg, df === dg];
}`,
    notes: [
      header,
      N(2, 'Finds the largest exponent written in either polynomial, top.', 'The coefficient tables need one slot for every exponent from 0 up to top.', 'Math.max over the exponents of both term lists, spread into one call.', 'Sizing each table by its own polynomial works too; one shared size keeps them aligned.', 'Sizing a dense table before filling it.'),
      N(3, 'Makes f\'s coefficient table, cf, all zeros.', 'cf[e] will hold the total coefficient of n^e in f.', 'top + 1 slots cover exponents 0 to top.', 'A Map from exponent to coefficient avoids the huge table; that is the step towards the fast idea.', 'A dense array indexed by exponent.'),
      N(4, 'Makes g\'s coefficient table, cg, all zeros.', 'cg[e] will hold the total coefficient of n^e in g.', 'Same size as cf, so both run from exponent 0 to top.', 'Reusing cf for g would lose f\'s table before it is read.', 'A dense array indexed by exponent.'),
      N(5, 'Visits each term of f, i.', 'Every term adds to one slot of the table.', 'i runs over f\'s term indices.', 'A for...of loop reads the same terms without the index.', 'Folding a list of terms into a table.'),
      N(6, 'Adds this term\'s coefficient into the slot for its exponent.', 'Repeated exponents combine: 2n³ + 0n³ is 2n³.', 'f[i][1] is the exponent (the slot), f[i][0] the coefficient (the amount).', 'Overwriting with = instead of += would lose earlier terms with the same exponent.', 'Combining like terms.'),
      N(8, 'Visits each term of g, j.', 'g needs its own table built the same way.', 'j runs over g\'s term indices.', 'A shared helper function would avoid writing the loop twice.', 'Folding a list of terms into a table.'),
      N(9, 'Adds this term\'s coefficient into g\'s slot for its exponent.', 'Like terms of g combine just like those of f.', 'g[j][1] picks the slot, g[j][0] is added to it.', 'Plain = would drop earlier terms with the same exponent.', 'Combining like terms.'),
      N(11, 'Starts f\'s degree guess at the top exponent.', 'The degree is the highest exponent with a non-zero total, so the search starts high.', 'df will step down until it lands on a non-zero slot.', 'Scanning upwards and keeping the last non-zero slot reads every slot.', 'Searching from the top for the first hit.'),
      N(12, 'Keeps going while f\'s slot at df is zero.', 'A zero coefficient contributes nothing, so it cannot be the leading term.', 'f has a positive coefficient somewhere, so the loop always stops at 0 or above.', 'Without that guarantee the loop would need a df >= 0 guard.', 'Skipping empty slots from the top.'),
      N(13, 'Moves f\'s degree guess one exponent down.', 'The current slot is zero, so the leading term is lower.', 'df shrinks by one.', 'Jumping straight to the answer needs the exponents in a sorted structure.', 'Stepping down a dense table.'),
      N(15, 'Starts g\'s degree guess at the top exponent.', 'g\'s degree is found the same way as f\'s.', 'dg will step down to the first non-zero slot of cg.', 'Finding both degrees in one loop is possible but harder to read.', 'Searching from the top for the first hit.'),
      N(16, 'Keeps going while g\'s slot at dg is zero.', 'Zero slots of g are not its leading term.', 'g also has a positive coefficient, so the loop stops at 0 or above.', 'A df-style guard would be needed for an all-zero g.', 'Skipping empty slots from the top.'),
      N(17, 'Moves g\'s degree guess one exponent down.', 'The current slot is zero, so g\'s leading term is lower.', 'dg shrinks by one.', 'Sorting g\'s exponents would find it without visiting every slot.', 'Stepping down a dense table.'),
      N(19, 'Returns the three answers: O, Ω and Θ.', 'For polynomials with positive leading terms, growth is decided by the degrees alone.', 'f is O(g) when df ≤ dg, Ω(g) when df ≥ dg, Θ(g) when they are equal.', 'Evaluating f(n) and g(n) at a large n would overflow and can mislead.', 'Turning two degrees into asymptotic comparisons.'),
    ],
    complexity: { time: 'O(t + E)', space: 'O(E)', reason: 'The t terms are added into tables with E = largest exponent + 1 slots, and each table is scanned from the top; with exponents up to 10^9 the tables alone are too large.' },
  },
  optimal: {
    name: 'Track the largest exponent with a non-zero coefficient',
    idea: 'Only the leading term decides how fast a polynomial grows, and since coefficients are never negative, like terms cannot cancel. So one pass over each term list, keeping the largest exponent whose coefficient is above 0, gives the degree; then compare the two degrees.',
    watch: ['i', 'df', 'j', 'dg'],
    listing: `function solve({ f, g }) {
  let df = -1;
  for (let i = 0; i < f.length; i++) {
    if (f[i][0] > 0 && f[i][1] > df) {
      df = f[i][1];
    }
  }
  let dg = -1;
  for (let j = 0; j < g.length; j++) {
    if (g[j][0] > 0 && g[j][1] > dg) {
      dg = g[j][1];
    }
  }
  return [df <= dg, df >= dg, df === dg];
}`,
    notes: [
      header,
      N(2, 'Starts f\'s degree at -1, below any real exponent.', 'The first term with a positive coefficient will replace it.', 'Exponents are 0 or more, so -1 can never win a comparison.', 'Starting at f[0][1] would be wrong if that term\'s coefficient is 0.', 'A running maximum with a sentinel.'),
      N(3, 'Visits each term of f, i.', 'Any term could be the leading one; terms are not sorted.', 'i runs over f\'s term indices once.', 'Sorting the terms by exponent first costs O(t log t) for no gain.', 'A single pass to find a maximum.'),
      N(4, 'Checks that the term is real (coefficient above 0) and higher than the best so far.', 'A zero coefficient adds nothing to growth, so its exponent must not count.', 'Both tests joined with &&; the coefficient test comes first.', 'Skipping the coefficient test would let 0n^9 claim degree 9.', 'Filtering, then keeping the maximum.'),
      N(5, 'Records this exponent as f\'s degree so far.', 'It is the highest exponent with a real coefficient seen yet.', 'df takes the term\'s exponent, f[i][1].', 'Math.max(df, f[i][1]) inside a coefficient check does the same.', 'Updating a running maximum.'),
      N(8, 'Starts g\'s degree at -1, below any real exponent.', 'g\'s degree is found the same way.', 'The first positive-coefficient term of g replaces it.', 'Reusing df for g would lose f\'s degree.', 'A running maximum with a sentinel.'),
      N(9, 'Visits each term of g, j.', 'Any of g\'s terms could be its leading one.', 'j runs over g\'s term indices once.', 'A helper function shared by f and g would avoid the second loop.', 'A single pass to find a maximum.'),
      N(10, 'Checks that g\'s term is real and higher than g\'s best so far.', 'Zero-coefficient terms of g must not raise its degree either.', 'Coefficient test first, then the exponent comparison.', 'Dropping the coefficient test is the classic bug here.', 'Filtering, then keeping the maximum.'),
      N(11, 'Records this exponent as g\'s degree so far.', 'It is the highest real exponent of g seen yet.', 'dg takes g[j][1].', 'Math.max would be an equal choice.', 'Updating a running maximum.'),
      N(14, 'Returns the three answers: O, Ω and Θ.', 'With non-negative coefficients, growth depends only on the degrees.', 'f is O(g) when df ≤ dg, Ω(g) when df ≥ dg, and Θ(g) exactly when they are equal.', 'Evaluating both at a large n would overflow long before it proved anything.', 'Turning two degrees into asymptotic comparisons.'),
    ],
    complexity: { time: 'O(t)', space: 'O(1)', reason: 'Each of the t terms of both polynomials is looked at once; only the two degrees are kept.' },
  },
  teaching: {
    statement: 'Two polynomials f(n) and g(n) are given as lists of terms [coefficient, exponent]. Coefficients are never negative, exponents may repeat, and each polynomial has at least one coefficient above 0. Decide three things about their growth as n gets large: is f in O(g), is f in Ω(g), and is f in Θ(g)? Answer each with YES or NO.',
    inputFormat: 'f, g: lists of terms "coefficient exponent". Coefficients and exponents are whole numbers, 0 or more.',
    outputFormat: 'Three words, YES or NO each, separated by single spaces: f = O(g), f = Ω(g), f = Θ(g).',
    intuition: 'A polynomial grows like its leading term, the highest power with a non-zero coefficient. Lower terms and constant factors do not matter. So the whole question reduces to comparing two degrees: smaller or equal gives O, larger or equal gives Ω, equal gives Θ.',
    bruteForce: 'Build a dense coefficient table for each polynomial, combine like terms, and scan from the top for the first non-zero slot: O(t + E) time and O(E) memory, where E is the largest exponent — impossible for exponents near 10^9.',
    optimal: 'One pass over each term list keeping the largest exponent with a positive coefficient, then compare: O(t) time, O(1) memory.',
    edgeCases: ['A term with coefficient 0 does not count, even if it has the highest exponent.', 'Repeated exponents: since coefficients are not negative, they can only add up, never cancel.', 'Two constants (degree 0 each) grow the same: YES YES YES.', 'Equal degrees with very different coefficients are still Θ of each other.'],
    mistakes: ['Taking the largest exponent without checking that its coefficient is above 0.', 'Comparing coefficients when the degrees are equal; constant factors do not change the class.', 'Trying to evaluate f(n) and g(n) at a big n, which overflows and proves nothing.'],
    hints: ['Which single term of a polynomial decides how fast it grows?', 'If the degrees are equal, does a bigger coefficient change O, Ω or Θ?'],
    interview: 'State the definitions first: O is "at most a constant times", Ω "at least", Θ both. Then argue that only the degrees matter for polynomials with a positive leading coefficient, and point out the zero-coefficient trap.',
  },
  examples: [
    { name: 'Same degree', raw: { f: '4 3; 1 0', g: '2 3; 9 1' }, why: 'Both have degree 3; the coefficients 4 and 2 do not matter: YES YES YES.' },
    { name: 'f grows slower', raw: { f: '6 1', g: '1 4; 3 2' }, why: 'Degree 1 against degree 4: f is O(g) but not Ω(g): YES NO NO.' },
    { name: 'Zero term at the top', raw: { f: '0 9; 2 5; 1 1', g: '8 4; 0 9' }, why: 'The n^9 terms have coefficient 0 and are ignored; degree 5 beats 4: NO YES NO.' },
    { name: 'Two constants', raw: { f: '5 0', g: '1 0; 2 0' }, why: 'Both are constants (degree 0), and g\'s repeated exponent just adds up: YES YES YES.' },
  ],
  generate(rand) {
    const poly = (): string => {
      const n = randInt(rand, 1, MAX_TERMS);
      const hiExp = rand() < 0.6 ? 4 : MAX_EXP;
      const ts: Term[] = Array.from({ length: n }, () => [rand() < 0.3 ? 0 : randInt(rand, 1, MAX_COEF), randInt(rand, 0, hiExp)]);
      if (!ts.some(([c]) => c > 0) && ts[0] !== undefined) ts[0][0] = randInt(rand, 1, MAX_COEF);
      return ts.map(([c, e]) => `${S(c)} ${S(e)}`).join('; ');
    };
    return { f: poly(), g: poly() };
  },
});
