import type { Parsed, Viz } from '../../../types.js';
import { textViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly replacements: Array<[string, string]>;
  readonly text: string;
}

const MAX_KEYS = 6;
const MAX_VALUE = 8;
const MAX_OUT = 60;
const VALUE = /^(?:[a-z0-9_]|%[A-Z]%)+$/;
const TEXT = /^%[A-Z]%(?:_%[A-Z]%)*$/;

const header = solveNote(
  'returns the text with every %X% placeholder replaced by its value, repeating until no placeholder is left',
  'replacements (pairs [key, value]) and text (placeholders joined by underscores)',
  'A plain function; the lookup table and the finished expansions are local to it.',
  'Template engines, configuration files that refer to other settings, and macro expansion.',
);

/** Fully expands every key by plain repeated rewriting (used by the parser and the oracle). */
function expandAll(pairs: ReadonlyArray<readonly [string, string]>): Map<string, string> | null {
  const val = new Map(pairs.map(([k, v]) => [k, v] as const));
  for (let round = 0; round <= pairs.length; round++) {
    let open = false;
    for (const [k, v] of val) {
      const next = v.replace(/%([A-Z])%/g, (m, x: string) => {
        const w = val.get(x) ?? m;
        return w.includes('%') ? m : w;
      });
      val.set(k, next);
      if (next.includes('%')) open = true;
    }
    if (!open) return val;
  }
  return null;
}

function pic(v: Readonly<Record<string, unknown>>, input: In): Viz {
  const done = v['done'] instanceof Map ? (v['done'] as Map<string, string>) : null;
  const rows = input.replacements.map(([k, val]) => {
    const full = done?.get(k);
    const text = full ?? val;
    return { label: full === undefined ? `${k} =` : `${k} done`, text, done: full === undefined ? [] : [...text].map((_, i) => i) };
  });
  if (typeof v['s'] === 'string') {
    const s = v['s'];
    const at = typeof v['at'] === 'number' && v['at'] >= 0 ? v['at'] : -1;
    return textViz([{ label: 's', text: s, hot: at < 0 ? [] : [at, at + 1, at + 2] }, ...rows], 'the text being rewritten, then the replacement table');
  }
  const result = typeof v['result'] === 'string' ? v['result'] : '';
  return textViz([{ label: 'result', text: result.length === 0 ? ' ' : result }, ...rows], 'the answer so far, then each key (raw, or done once expanded)');
}

function parseInput(raw: Readonly<Record<string, string>>): Parsed<In> {
  const lines = (raw['replacements'] ?? '').split('\n').map((l) => l.trim()).filter((l) => l.length > 0);
  if (lines.length === 0) return err('replacements', 'Enter at least one replacement, like "A=abc".');
  if (lines.length > MAX_KEYS) return err('replacements', `${S(lines.length)} replacements is over the limit of ${S(MAX_KEYS)}.`);
  const pairs: Array<[string, string]> = [];
  for (const [i, l] of lines.entries()) {
    const m = /^([A-Z])\s*=\s*(\S+)$/.exec(l);
    if (m === null) return err('replacements', `Line ${S(i + 1)} ("${l}") should look like A=value: one capital letter, "=", then the value.`);
    const key = m[1] as string;
    const value = m[2] as string;
    if (value.length > MAX_VALUE) return err('replacements', `Line ${S(i + 1)}: the value is ${S(value.length)} characters; at most ${S(MAX_VALUE)} are allowed.`);
    if (!VALUE.test(value)) return err('replacements', `Line ${S(i + 1)}: the value may use a–z, 0–9, _ and whole placeholders like %B% only.`);
    if (pairs.some(([k]) => k === key)) return err('replacements', `Key ${key} is defined twice; every key must be unique.`);
    pairs.push([key, value]);
  }
  for (const [k, v] of pairs) {
    for (const m of v.matchAll(/%([A-Z])%/g)) {
      if (!pairs.some(([x]) => x === m[1])) return err('replacements', `The value of ${k} uses %${m[1] ?? ''}%, but ${m[1] ?? ''} has no replacement.`);
    }
  }
  const full = expandAll(pairs);
  if (full === null) return err('replacements', 'Some keys refer to each other in a circle, so they can never be fully replaced.');
  const text = (raw['text'] ?? '').trim();
  if (text === '') return err('text', 'Enter the text, placeholders joined by underscores, like %A%_%B%.');
  if (!TEXT.test(text)) return err('text', 'The text must be placeholders like %A% joined by single underscores, nothing else.');
  const used = [...text.matchAll(/%([A-Z])%/g)].map((m) => m[1] as string);
  if (used.length > MAX_KEYS) return err('text', `${S(used.length)} placeholders is over the limit of ${S(MAX_KEYS)}.`);
  const missing = used.find((k) => !full.has(k));
  if (missing !== undefined) return err('text', `%${missing}% has no replacement.`);
  const length = used.reduce((t, k) => t + (full.get(k) ?? '').length, used.length - 1);
  if (length > MAX_OUT) return err('text', `The finished text would be ${S(length)} characters; at most ${S(MAX_OUT)} keep the picture readable.`);
  return { ok: true, input: { replacements: pairs, text } };
}

export const applySubstitutions = problem<In, string>({
  id: 'apply-substitutions',
  title: 'Apply Substitutions',
  source: restCredit(631, 'Apply Substitutions', [
    tufPage('apply-substitutions', 'Apply Substitutions'),
    doocs(3481, 'Apply Substitutions'),
    leetcode('apply-substitutions', 3481, 'Apply Substitutions'),
  ]),
  family: 'graph',
  catalogueIds: ['t0631'],
  fields: [
    { name: 'replacements', label: 'Replacements', hint: `One per line: "A=value". Key: one capital letter. Value: 1 to ${S(MAX_VALUE)} characters of a–z, 0–9, _ and placeholders like %B%. 1 to ${S(MAX_KEYS)} lines, no circular references.`, multiline: true },
    { name: 'text', label: 'Text', hint: 'Placeholders joined by underscores, like %B%_%A%. Every key used must be defined.' },
  ],
  limits: `1–${S(MAX_KEYS)} keys, values of 1–${S(MAX_VALUE)} characters, at most ${S(MAX_KEYS)} placeholders in the text and a final text of at most ${S(MAX_OUT)} characters. (The original allows 10 keys and requires the text to use every key exactly once; here keys may be left out or repeated.)`,
  parse: parseInput,
  oracle({ replacements, text }) {
    const full = expandAll(replacements) ?? new Map<string, string>();
    return text.replace(/%([A-Z])%/g, (_m, k: string) => full.get(k) ?? '');
  },
  format: (o) => o,
  pic,
  brute: {
    name: 'Rewrite the first placeholder until none is left',
    idea: 'Find the first % in the text, read the key after it, and splice that key\'s raw value in place of the three characters %X%. Repeat until the text has no % at all. Simple, but the same key is expanded again every time it appears, and the scan always restarts from the beginning.',
    watch: ['value', 's', 'at', 'key'],
    listing: `function solve({ replacements, text }) {
  const value = new Map(replacements);
  let s = text;
  let at = s.indexOf('%');
  let key = '';
  while (at !== -1) {
    key = s[at + 1];
    s = s.slice(0, at) + value.get(key) + s.slice(at + 3);
    at = s.indexOf('%');
  }
  return s;
}`,
    notes: [
      header,
      N(2, 'Builds a lookup table from key to raw value.', 'Each placeholder needs its value found quickly.', 'new Map takes the list of [key, value] pairs directly.', 'Scanning the pair list for each placeholder would cost O(m) per lookup.', 'Turning a list of definitions into a dictionary.'),
      N(3, 'Copies the text into s, the string being rewritten.', 'The rewriting changes the string step by step.', 'Strings are immutable, so s is simply reassigned each time.', 'An array of characters could be edited in place but is harder to read.', 'Repeated string rewriting.'),
      N(4, 'Finds the first % in s.', 'A % always opens a placeholder %X%, so this is the next one to replace.', 'indexOf returns the position, or -1 if there is none.', 'A regular expression would also find it, with more machinery.', 'Locating the next token to process.'),
      N(5, 'Prepares key, the letter inside the placeholder.', 'Declared once so every step can show it.', 'Set from the character after the % each pass.', 'A const inside the loop would hide it from other steps.', 'Loop variables of a rewriting loop.'),
      N(6, 'Repeats while some placeholder is left.', 'The answer has no % at all.', 'at is -1 only when indexOf found nothing.', 'A fixed number of passes cannot know how deep the nesting goes.', 'Rewrite-until-done loops.'),
      N(7, 'Reads the key letter right after the %.', 'Every placeholder is exactly %, one letter, %.', 'Indexes the character at at + 1.', 'Parsing up to the next % would handle longer keys; keys here are one letter.', 'Reading a fixed-width token.'),
      N(8, 'Replaces %X% with the key\'s raw value.', 'The raw value may itself contain placeholders, which later passes will catch.', 'Keeps everything before at, adds the value, then everything after the closing % (at + 3).', 'String.replace with the placeholder text would also work for the first match.', 'Splicing text into a string.'),
      N(9, 'Finds the next % from the start of s.', 'The spliced value may have brought new placeholders in at this very place.', 'indexOf scans again from position 0.', 'Starting the scan at at would be faster and still correct, but this keeps the rule simple.', 'Restarting a scan after an edit.'),
      N(11, 'Returns the fully rewritten text.', 'No % is left, so every placeholder has been replaced.', 'Returns s as it is.', 'Nothing else needs building.', 'The end of a rewriting loop.'),
    ],
    complexity: { time: 'O(P · L)', space: 'O(L)', reason: 'P placeholders get replaced in total (a key used many times is expanded every time) and each replacement copies and rescans the text of length up to L, the final length.' },
  },
  optimal: {
    name: 'Expand each key once, with a memo',
    idea: 'The keys form a dependency graph without cycles. Expand a key by splitting its value at the % signs: even pieces are plain text, odd pieces are keys, expanded recursively. Store every finished expansion, so a key used many times is worked out only once. Then build the answer from the text the same way.',
    watch: ['key', 'parts', 'i', 'out', 'done', 'top', 'j', 'result'],
    listing: `function solve({ replacements, text }) {
  const value = new Map(replacements);
  const done = new Map();
  function expand(key) {
    if (done.has(key)) {
      return done.get(key);
    }
    const parts = value.get(key).split('%');
    let out = '';
    for (let i = 0; i < parts.length; i++) {
      out += i % 2 === 1 ? expand(parts[i]) : parts[i];
    }
    done.set(key, out);
    return out;
  }
  const top = text.split('%');
  let result = '';
  for (let j = 0; j < top.length; j++) {
    result += j % 2 === 1 ? expand(top[j]) : top[j];
  }
  return result;
}`,
    notes: [
      header,
      N(2, 'Builds a lookup table from key to raw value.', 'expand needs each key\'s value in O(1).', 'new Map takes the [key, value] pairs directly.', 'An array indexed by letter code would also work.', 'Turning definitions into a dictionary.'),
      N(3, 'Creates the memo: key to its fully expanded text.', 'A key used in many places should be expanded only once.', 'An empty Map, filled as expansions finish.', 'Without it, shared keys are re-expanded every time, which can blow up exponentially.', 'Memoised recursion (top-down dynamic programming).'),
      N(4, 'Defines expand, which returns the fully replaced text of one key.', 'A value may contain other keys, which need the same treatment: recursion fits.', 'Depth-first: inner keys finish before the outer one is stored.', 'Kahn\'s topological sort could expand keys bottom-up without recursion.', 'Depth-first search over a dependency graph.'),
      N(5, 'Checks whether this key was already expanded.', 'If so, its finished text can be reused.', 'done.has looks the key up in the memo.', 'Checking value instead would miss the work already done.', 'The memo check of memoised recursion.'),
      N(6, 'Returns the stored expansion.', 'It is already free of placeholders.', 'done.get returns the stored string.', 'Recomputing would give the same string with more work.', 'Returning a cached result.'),
      N(8, 'Splits the raw value at every %.', 'Placeholders are %X%, so between two % signs there is always a key.', 'split puts plain text at even positions and keys at odd positions.', 'A regular expression with a replace callback does the same in one call.', 'Tokenising a template string.'),
      N(9, 'Starts the expanded text out as empty.', 'The pieces are appended to it in order.', 'An empty string.', 'Collecting pieces in an array and joining them is faster for long texts.', 'Building a string piece by piece.'),
      N(10, 'Walks the pieces in order.', 'Every piece contributes to the expansion, in its original position.', 'i runs over every index of parts.', 'for...of would lose the index that says text or key.', 'Processing tokens in sequence.'),
      N(11, 'Appends the piece: expanded if it is a key, as is if it is text.', 'Odd positions are keys; even positions are plain text.', 'A conditional expression; the recursive call finishes before the append.', 'Checking the piece for capitals instead of its position would confuse text like "A" (not possible here, but fragile).', 'Recursive substitution.'),
      N(13, 'Stores the finished expansion of key.', 'Later uses of this key will reuse it.', 'done.set writes it into the memo.', 'Storing before expanding would cache an unfinished text.', 'Filling the memo after the work is done.'),
      N(14, 'Returns the finished expansion.', 'The caller appends it to its own text.', 'Returns the string out that was just stored.', 'Returning done.get(key) gives the same string.', 'Returning a computed result from recursion.'),
      N(16, 'Splits the input text at every %.', 'The text is placeholders joined by underscores; the same split finds the keys.', 'Odd positions are keys, even positions are "_" or empty ends.', 'Splitting at "_" first would need the % signs stripped separately.', 'Tokenising the top-level template.'),
      N(17, 'Starts the answer out as empty.', 'The expanded pieces are appended in order.', 'An empty string.', 'An array and join would also work.', 'Building the final string.'),
      N(18, 'Walks the pieces of the text.', 'Every piece contributes, in place.', 'j runs over every index of top.', 'Same reasoning as the inner loop.', 'Processing tokens in sequence.'),
      N(19, 'Appends the piece, expanded when it is a key.', 'Same rule as inside expand: odd positions are keys.', 'A conditional expression calling expand.', 'Treating the text as one more key value would reuse expand directly.', 'Applying a template.'),
      N(21, 'Returns the fully replaced text.', 'Every key piece has been replaced by its expansion.', 'Returns the built string result.', 'Nothing else is needed.', 'The end of template expansion.'),
    ],
    complexity: { time: 'O(m + n · L)', space: 'O(m + n · L)', reason: 'Each of the m keys is expanded once; building its text costs up to L, the length of an expansion, for n keys in total. The memo stores one expanded string per key, and the recursion is at most m deep.' },
  },
  teaching: {
    statement: 'You are given a list of replacements, each a capital-letter key and a short value, and a text made of placeholders like %A% joined by underscores. A value may itself contain placeholders. Replace every placeholder in the text by its key\'s value, and keep replacing until no placeholder is left. No key depends on itself, directly or through others.',
    inputFormat: 'replacements: lines "A=value", values made of a–z, 0–9, _ and placeholders %X%. text: placeholders joined by underscores, like %C%_%A%.',
    outputFormat: 'One string: the text with every placeholder replaced, all the way down, so no % sign is left.',
    intuition: 'Draw an arrow from a key to every key its value uses. With no cycles this is a DAG, so every key has a final text. Work it out depth-first and remember it: each key is then expanded once, however often it is used.',
    bruteForce: 'Repeatedly find the first %X% in the text and splice in X\'s raw value until no % is left. Every use of a key is expanded again, and each splice copies the whole text.',
    optimal: 'Memoised DFS: expand(key) splits the value at %, expands the key pieces recursively, joins and caches. Then expand the text\'s pieces. O(m + n · L).',
    edgeCases: ['A single key with a plain value: one replacement and done.', 'A value with no placeholders: its expansion is the value itself.', 'One key used by several others: expanded once, reused from the memo.', 'Underscores inside values: they are plain text, not separators.'],
    mistakes: ['Replacing only one level, leaving placeholders that came from values.', 'Splitting the text at "_" and forgetting values may contain "_" too.', 'Not caching, so a key shared by many others is expanded again and again.', 'Caching a key before its expansion is finished.'],
    hints: ['If B\'s value mentions C, which must be finished first?', 'Draw the keys as nodes and "uses" as arrows. What shape is it?', 'How can you avoid working out the same key twice?'],
    interview: 'Call it a dependency graph and mention that the "no cycles" promise makes it a DAG, so either memoised DFS or Kahn\'s topological order works. If cycles were possible, detect them with a "visiting" mark during the DFS.',
  },
  examples: [
    { name: 'Chain of three', raw: { replacements: 'A=x%B%\nB=y%C%\nC=zz', text: '%C%_%A%_%B%' }, why: 'A needs B, which needs C. C is finished first, so later uses of C and B come straight from the memo. Answer zz_xyzz_yzz.' },
    { name: 'One plain key', raw: { replacements: 'A=hello', text: '%A%' }, why: 'The smallest case: one key, no nesting.' },
    { name: 'Shared key used twice', raw: { replacements: 'P=%Q%%Q%\nQ=ab\nR=%P%_%Q%', text: '%R%_%P%_%Q%' }, why: 'Q appears in P twice and in R; the memo expands it once. The underscore inside R is plain text.' },
    { name: 'No nesting at all', raw: { replacements: 'K=k1\nM=m_2', text: '%M%_%K%' }, why: 'Values with no placeholders are copied as they are; the text order decides the answer order.' },
  ],
  generate(rand) {
    const letters = 'ABCDEFGHJKMPQRSTWXYZ';
    for (;;) {
      const k = randInt(rand, 1, 5);
      const keys: string[] = [];
      while (keys.length < k) {
        const c = letters[randInt(rand, 0, letters.length - 1)] ?? 'A';
        if (!keys.includes(c)) keys.push(c);
      }
      const lines = keys.map((key, i) => {
        let v = '';
        const pieces = randInt(rand, 1, 3);
        for (let p = 0; p < pieces; p++) {
          const later = keys.slice(i + 1);
          const add = later.length > 0 && rand() < 0.5 ? `%${later[randInt(rand, 0, later.length - 1)] ?? ''}%` : 'abcxyz01_'.slice(randInt(rand, 0, 6)).slice(0, randInt(rand, 1, 2));
          if (v.length + add.length <= MAX_VALUE) v += add;
        }
        return `${key}=${v === '' ? 'q' : v}`;
      });
      const order = keys.slice().sort(() => rand() - 0.5);
      const raw = { replacements: lines.join('\n'), text: order.map((x) => `%${x}%`).join('_') };
      if (parseInput(raw).ok) return raw;
    }
  },
});
