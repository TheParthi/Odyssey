import type { Parsed, Viz } from '../../../types.js';
import { lower, randWord, textViz, wordList } from '../../basics/kit.js';
import { N, doocs, leetcode, problem, randInt, restCredit, solveNote, tufPage, type Vars } from '../kit.js';

interface In {
  readonly words: string[];
  readonly s: string;
}

const header = solveNote(
  'returns s with every place a keyword occurs wrapped in <b> and </b>, using as few tag pairs as possible',
  'words and s',
  'A plain function is enough: a list and a string in, one string out.',
  'Highlighting search terms in a snippet of text without nesting or repeating tags.',
);

const num = (x: unknown): number | null => (typeof x === 'number' ? x : null);

/** s with its bold letters marked and the letter being looked at, plus the output so far. */
function boldPic(v: Vars, input: In): Viz {
  const bold = Array.isArray(v['bold']) ? (v['bold'] as boolean[]) : [];
  const done = bold.flatMap((b, k) => (b ? [k] : []));
  const j = num(v['j']);
  const i = num(v['i']);
  const hot = j !== null && j < input.s.length && v['out'] === '' ? [j] : i !== null && i < input.s.length ? [i] : [];
  const rows = [{ label: 's (bold letters marked)', text: input.s, hot, done }];
  const out = typeof v['out'] === 'string' ? v['out'] : '';
  if (out !== '') rows.push({ label: 'output so far', text: out, hot: [], done: [] });
  return textViz(rows, 'letters, by index');
}

export const boldWordsInString = problem<In, string>({
  id: 'bold-words-in-string',
  title: 'Bold Words in String',
  source: restCredit(497, 'Bold Words in String', [
    tufPage('bold-words-in-string', 'Bold Words in String'),
    doocs(758, 'Bold Words in String'),
    leetcode('bold-words-in-string', 758, 'Bold Words in String'),
  ]),
  family: 'trie',
  catalogueIds: ['t0497'],
  fields: [
    { name: 'words', label: 'Keywords', hint: 'Up to 5 lowercase words of 1–4 letters, separated by commas or spaces. May be empty.' },
    { name: 's', label: 'Text s', hint: 'Lowercase letters a–z, 1 to 12 of them.' },
  ],
  limits: 'words: 0–5 keywords of 1–4 letters; s: 1–12 letters. (The original allows 50 keywords of up to 10 letters and a 500-letter s; Odyssey keeps it small so every letter can be followed.)',
  parse(raw): Parsed<In> {
    const w = wordList(raw['words'], 'words', { min: 0, max: 5, maxLen: 4 });
    if (!w.ok) return w;
    const s = lower(raw['s'], 's', 12);
    if (!s.ok) return s;
    return { ok: true, input: { words: w.input, s: s.input } };
  },
  oracle({ words, s }) {
    const spans: Array<[number, number]> = [];
    for (const w of words) for (let at = s.indexOf(w); at !== -1; at = s.indexOf(w, at + 1)) spans.push([at, at + w.length]);
    spans.sort((x, y) => x[0] - y[0]);
    const merged: Array<[number, number]> = [];
    for (const [a, b] of spans) {
      const last = merged[merged.length - 1];
      if (last !== undefined && a <= last[1]) last[1] = Math.max(last[1], b);
      else merged.push([a, b]);
    }
    let res = '';
    let from = 0;
    for (const [a, b] of merged) {
      res += `${s.slice(from, a)}<b>${s.slice(a, b)}</b>`;
      from = b;
    }
    return res + s.slice(from);
  },
  format: (o) => o,
  pic: boldPic,
  brute: {
    name: 'Try every keyword at every position, mark letters, then tag',
    idea: 'For every start position of s and every keyword, test whether the keyword starts there; if it does, mark each of its letters bold. Then walk s once and open a tag where a bold run starts and close it where the run ends, which merges overlapping and touching matches for free. Every keyword is compared at every position.',
    watch: ['i', 'w', 'j', 'bold', 'out'],
    listing: `function solve({ words, s }) {
  const bold = new Array(s.length).fill(false);
  let i = 0;
  let w = 0;
  let j = 0;
  let out = '';
  for (i = 0; i < s.length; i++) {
    for (w = 0; w < words.length; w++) {
      if (s.startsWith(words[w], i)) {
        for (j = i; j < i + words[w].length; j++) {
          bold[j] = true;
        }
      }
    }
  }
  for (i = 0; i < s.length; i++) {
    if (bold[i] && (i === 0 || !bold[i - 1])) {
      out = out + '<b>';
    }
    out = out + s[i];
    if (bold[i] && (i === s.length - 1 || !bold[i + 1])) {
      out = out + '</b>';
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Starts one bold flag per letter of s, all off.', 'Marking letters instead of ranges makes overlapping and touching matches merge by themselves.', 'An array of s.length false values.', 'A list of (start, end) ranges works too but then needs sorting and merging.', 'Marking covered positions instead of merging intervals.'),
      N(3, 'Declares the position i before the loops.', 'i is watched and reused by both passes over s.', 'let i = 0, reused by later loops.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(4, 'Declares the keyword index w before the loop.', 'w is watched on every step.', 'let w = 0, reused by its loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(5, 'Declares the marking index j before the loop.', 'j is watched while letters are marked.', 'let j = 0, reused by its loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Starts the output as an empty string.', 'Letters and tags are appended left to right.', "out = '' (an empty string).", 'An array joined at the end would also work.', 'Building a string piece by piece.'),
      N(7, 'Tries every start position of s.', 'A keyword may begin at any position.', 'i runs from 0 to the last letter.', 'Searching each keyword with indexOf would find the same matches.', 'All-positions substring search.'),
      N(8, 'Tries every keyword at this position.', 'Any of them might start here.', 'w runs over the keyword list.', 'A trie checks all keywords in one walk; that is the optimal approach.', 'Testing several patterns at one place.'),
      N(9, 'Checks whether this keyword starts at position i.', 'Only a full match makes letters bold.', 's.startsWith(word, i) compares the letters from i on.', 's.slice(i, i + len) === word does the same with a copy.', 'Matching a pattern at a fixed position.'),
      N(10, 'Visits each letter the keyword covers.', 'All of them must become bold.', 'j runs from i to i + length - 1.', 'bold.fill(true, i, i + len) marks them in one call.', 'Marking a range of positions.'),
      N(11, 'Marks letter j as bold.', 'It lies inside a keyword occurrence.', 'bold[j] = true; marking twice is harmless.', 'Counting coverage would also work but only on/off matters.', 'Painting covered positions.'),
      N(16, 'Walks s once to write the output.', 'Tags go exactly where bold runs start and end.', 'i runs from 0 to the last letter.', 'Building from merged ranges is the other common way.', 'Turning a mask back into marked-up text.'),
      N(17, 'Checks whether a bold run starts at i.', 'A run starts at a bold letter with no bold letter just before it.', 'bold[i], and i is the first letter or bold[i - 1] is false.', 'Tracking an "inside bold" flag would do the same.', 'Detecting the start of a run.'),
      N(18, 'Opens a bold tag.', 'A bold run begins here.', "out + '<b>' appends the opening tag.", 'Nothing simpler writes the tag.', 'Emitting markup.'),
      N(20, 'Copies letter i to the output.', 'Every letter of s appears once, bold or not.', 'out + s[i] appends the letter.', 'Nothing simpler copies it.', 'Building a string.'),
      N(21, 'Checks whether a bold run ends at i.', 'A run ends at a bold letter with no bold letter just after it.', 'bold[i], and i is the last letter or bold[i + 1] is false.', 'Closing on the next non-bold letter also works but misses the end of s.', 'Detecting the end of a run.'),
      N(22, 'Closes the bold tag.', 'The bold run ends here.', "out + '</b>' appends the closing tag.", 'Nothing simpler writes the tag.', 'Emitting markup.'),
      N(25, 'Returns the tagged string.', 'Every letter and tag has been written.', 'out is a plain string.', 'Returning the bold flags would leave the tagging to the caller.', 'The end of a string build.'),
    ],
    complexity: { time: 'O(n·k·L)', space: 'O(n)', reason: 'Each of the n positions tests each of the k keywords, comparing up to L letters, and a match marks up to L letters; the bold flags and the output take O(n).' },
  },
  optimal: {
    name: 'Keyword trie walked from each position, tracking how far bold reaches',
    idea: 'Put all keywords in a trie. From each position of s, walk the trie along s; every keyword end met tells how far a match from here reaches, and one walk checks all keywords at once. Keep reach, the furthest end of any match started so far: a letter is bold exactly when it lies before reach. Then write the tags as in the brute force.',
    watch: ['w', 'i', 'j', 'node', 'reach', 'bold', 'out'],
    listing: `function solve({ words, s }) {
  const kids = [{}];
  const isEnd = [false];
  const bold = new Array(s.length).fill(false);
  let w = 0;
  let i = 0;
  let j = 0;
  let node = 0;
  let reach = 0;
  let out = '';
  for (w = 0; w < words.length; w++) {
    node = 0;
    for (j = 0; j < words[w].length; j++) {
      if (kids[node][words[w][j]] === undefined) {
        kids[node][words[w][j]] = kids.length;
        kids.push({});
        isEnd.push(false);
      }
      node = kids[node][words[w][j]];
    }
    isEnd[node] = true;
  }
  for (i = 0; i < s.length; i++) {
    node = 0;
    for (j = i; j < s.length; j++) {
      if (kids[node][s[j]] === undefined) {
        break;
      }
      node = kids[node][s[j]];
      if (isEnd[node] && j + 1 > reach) {
        reach = j + 1;
      }
    }
    if (i < reach) {
      bold[i] = true;
    }
  }
  for (i = 0; i < s.length; i++) {
    if (bold[i] && (i === 0 || !bold[i - 1])) {
      out = out + '<b>';
    }
    out = out + s[i];
    if (bold[i] && (i === s.length - 1 || !bold[i + 1])) {
      out = out + '</b>';
    }
  }
  return out;
}`,
    notes: [
      header,
      N(2, 'Creates the keyword trie\u2019s child links, with one empty root.', 'kids[n] maps a letter to the child node of n; node 0 is the root.', 'An array of plain objects; each new node is a new {}.', 'Node objects with pointers would work too; flat arrays are easy to follow.', 'Array-based tries.'),
      N(3, 'Creates the end markers, false for the root.', 'isEnd[n] says whether some keyword ends at node n.', 'An array parallel to kids.', 'A count is not needed: one keyword ending here is enough.', 'Marking word ends in a trie.'),
      N(4, 'Starts one bold flag per letter of s, all off.', 'Flags merge overlapping and touching matches by themselves.', 'An array of s.length false values.', 'Merging (start, end) ranges is the other common way.', 'Marking covered positions.'),
      N(5, 'Declares the keyword index w.', 'w is watched while the trie is built.', 'let w = 0, reused by the build loop.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(6, 'Declares the position i.', 'i is watched and reused by both passes over s.', 'let i = 0, reused by two loops.', 'A for-header declaration hides it between passes.', 'Loop counters shown in a trace.'),
      N(7, 'Declares the letter index j.', 'j is reused for keyword letters and for the walk along s.', 'let j = 0, reused by two loops.', 'Separate names would also work; one keeps the watch list short.', 'Loop counters shown in a trace.'),
      N(8, 'Declares node, the current trie node.', 'Both building and walking move it down the trie.', 'let node = 0, the root.', 'Nothing simpler tracks the position in the trie.', 'Trie walks from the root downward.'),
      N(9, 'Starts reach at 0: no letter is covered yet.', 'reach is one past the last letter covered by any match found so far.', 'let reach = 0, an exclusive end index.', 'Marking every covered letter would also work, as the brute force does.', 'Sweeping with a furthest-end pointer.'),
      N(10, 'Starts the output as an empty string.', 'Letters and tags are appended left to right.', "out = '' (an empty string).", 'An array joined at the end would also work.', 'Building a string piece by piece.'),
      N(11, 'Adds every keyword to the trie.', 'The trie lets one walk test all keywords at once.', 'w runs over the keyword list.', 'Without a trie each keyword is tested separately.', 'Building a dictionary trie.'),
      N(12, 'Starts this keyword at the root.', 'Every keyword hangs from the root.', 'node goes back to 0.', 'Nothing simpler names the root.', 'Trie insertion, one node per letter.'),
      N(13, 'Visits every letter of the keyword.', 'Each letter is one step down the trie.', 'j runs over the keyword.', 'Nothing smaller covers every letter.', 'Walking a string.'),
      N(14, 'Checks whether the child for this letter is missing.', 'Keywords sharing a prefix share nodes; a new letter needs a new node.', 'Looks the letter up in the node\u2019s links.', 'The in operator tests the same thing.', 'Creating trie nodes on demand.'),
      N(15, 'Links the letter to a new node number.', 'The new node will be the next array slot.', 'kids.length is the index the push below creates.', 'A separate counter would also work.', 'Allocating ids in an array-based trie.'),
      N(16, 'Adds the new node\u2019s empty links.', 'It has no children yet.', 'kids.push({}) adds an empty link table.', 'Nothing simpler creates it.', 'Growing an array-based trie.'),
      N(17, 'Adds the new node\u2019s end marker.', 'No keyword ends there yet.', 'isEnd.push(false) keeps the arrays aligned.', 'Nothing simpler creates it.', 'Growing parallel arrays together.'),
      N(19, 'Moves down to the child for this letter.', 'The next letter continues from here.', 'node takes the child\u2019s number.', 'Nothing simpler moves down.', 'Trie walks from the root downward.'),
      N(21, 'Marks the last node as a keyword end.', 'Reaching this node while walking s means a whole keyword matched.', 'isEnd[node] = true.', 'Storing the keyword length would also work; the depth gives it anyway.', 'Marking word ends in a trie.'),
      N(23, 'Tries every start position of s.', 'Matches may start anywhere; reach carries coverage forward.', 'i runs from 0 to the last letter.', 'Nothing smaller covers every start.', 'All-positions matching with a trie.'),
      N(24, 'Starts the walk at the root.', 'Each start position begins a fresh walk.', 'node goes back to 0.', 'Aho-Corasick avoids restarting, at the cost of failure links.', 'Trie walks from the root downward.'),
      N(25, 'Walks along s from position i.', 'Each step tests the next letter against every keyword at once.', 'j runs from i on until the trie has no matching child.', 'Testing keywords one by one is the brute force.', 'Matching many patterns in one walk.'),
      N(26, 'Checks whether no keyword continues with this letter.', 'Then no longer match from i exists.', 'A missing link means no child for s[j].', 'Nothing simpler tests it.', 'Stopping a trie walk.'),
      N(27, 'Stops the walk from this start.', 'Every keyword starting at i has already been seen.', 'break leaves the inner loop.', 'Continuing would find nothing.', 'Early exit from a walk.'),
      N(29, 'Moves down to the child for s[j].', 's[i..j] is a prefix of some keyword.', 'node takes the child\u2019s number.', 'Nothing simpler moves down.', 'Trie walks from the root downward.'),
      N(30, 'Checks whether a keyword ends here and covers further than before.', 'Then the bold region extends to j.', 'isEnd[node] and j + 1 > reach.', 'Math.max on every keyword end does the same with no test.', 'Extending a furthest-end pointer.'),
      N(31, 'Extends reach past letter j.', 'Letters up to j are inside a match.', 'reach = j + 1, one past letter j.', 'Marking each letter would cost a loop.', 'Extending a furthest-end pointer.'),
      N(34, 'Checks whether letter i lies inside some match.', 'Every match that covers i starts at i or before, and all of those have been walked.', 'A plain comparison: i < reach.', 'Marking ranges in the walk is the brute-force way.', 'Sweeping with coverage.'),
      N(35, 'Marks letter i as bold.', 'It is covered by a keyword occurrence.', 'bold[i] = true for this letter.', 'Nothing simpler records it.', 'Painting covered positions.'),
      N(38, 'Walks s once to write the output.', 'Tags go where bold runs start and end.', 'i runs from 0 to the last letter.', 'Building from merged ranges is the other way.', 'Turning a mask into marked-up text.'),
      N(39, 'Checks whether a bold run starts at i.', 'A run starts at a bold letter with no bold letter before it.', 'bold[i], and i is first or bold[i - 1] is false.', 'An "inside bold" flag would do the same.', 'Detecting the start of a run.'),
      N(40, 'Opens a bold tag.', 'A bold run begins here.', "out + '<b>' appends the opening tag.", 'Nothing simpler writes the tag.', 'Emitting markup.'),
      N(42, 'Copies letter i to the output.', 'Every letter of s appears once.', 'out + s[i] appends the letter.', 'Nothing simpler copies it.', 'Building a string.'),
      N(43, 'Checks whether a bold run ends at i.', 'A run ends at a bold letter with no bold letter after it.', 'bold[i], and i is last or bold[i + 1] is false.', 'Closing on the next plain letter misses the end of s.', 'Detecting the end of a run.'),
      N(44, 'Closes the bold tag.', 'The bold run ends here.', "out + '</b>' appends the closing tag.", 'Nothing simpler writes the tag.', 'Emitting markup.'),
      N(47, 'Returns the tagged string.', 'Every letter and tag has been written.', 'out is a plain string.', 'Returning the bold flags would leave tagging to the caller.', 'The end of a string build.'),
    ],
    complexity: { time: 'O(K + n·L)', space: 'O(K + n)', reason: 'Building the trie costs the total keyword length K; from each of the n positions the walk goes at most L letters (the longest keyword), checking every keyword at once. The trie holds at most K nodes and the flags n.' },
  },
  teaching: {
    statement: 'You get a list of keywords and a string s. Every letter of s that lies inside an occurrence of some keyword must be shown in bold. Return s with <b> and </b> tags added, using as few tag pairs as possible: overlapping occurrences and occurrences that touch end to start share one pair.',
    inputFormat: 'words: zero or more lowercase keywords. s: a lowercase string.',
    outputFormat: 'One string: s with <b>…</b> around every maximal run of bold letters, and no other change.',
    intuition: 'Decide boldness letter by letter first; tags follow from where bold runs start and end. That turns "merge overlapping and touching intervals" into a simple left-to-right walk.',
    bruteForce: 'Test every keyword at every position and mark covered letters: O(n·k·L) time.',
    optimal: 'Store the keywords in a trie, walk it from each position of s to find every match at once, and track how far bold coverage reaches: O(K + n·L) time.',
    edgeCases: ['No keywords → s comes back unchanged.', 'Two matches that only touch ("ab" then "cd" in "abcd") share one tag pair.', 'A keyword that is a prefix of another (both start at the same place) — the longer one decides how far bold goes.', 'A single-letter s.'],
    mistakes: ['Wrapping each occurrence separately, giving nested or back-to-back tags.', 'Forgetting to close a bold run that reaches the last letter of s.', 'Stopping at the first keyword that matches at a position, when a longer one also matches there.'],
    hints: ['Can you first decide, for each letter, only whether it is bold?', 'When several keywords start at the same position, which one matters for coverage?'],
    interview: 'Mention that this is the same as "add bold tag in string". The mark-then-tag method is simple and safe; the trie removes the factor k. For very long texts, Aho-Corasick finds all matches in one pass.',
  },
  examples: [
    { name: 'Overlapping keywords', raw: { words: 'ten, net', s: 'tenetx' }, why: '"ten" covers 0–2 and "net" covers 2–4; they overlap, so one tag pair covers "tenet".' },
    { name: 'Touching and separate runs', raw: { words: 'ox', s: 'oxboxox' }, why: '"ox" occurs at 0, 3 and 5; the last two touch and merge, the first stays separate.' },
    { name: 'No keywords', raw: { words: '', s: 'q' }, why: 'An empty keyword list and a one-letter s: nothing is bold, so s comes back unchanged.' },
    { name: 'Partial paths and a prefix keyword', raw: { words: 'abcd, b, bca', s: 'abcabcd' }, why: 'Walks from some positions follow the trie for a few letters and then break off; "b" and "bca" share a path, and the longer match extends bold further.' },
  ],
  generate(rand) {
    const letters = rand() < 0.5 ? 'ab' : 'abc';
    const s = randWord(rand, randInt(rand, 1, 12), letters);
    const words = Array.from({ length: randInt(rand, 0, 5) }, () => randWord(rand, randInt(rand, 1, 4), letters));
    return { words: words.join(', '), s };
  },
});
