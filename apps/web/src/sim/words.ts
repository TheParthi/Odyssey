/** Words a newcomer has not met, each in one plain sentence. Shown beside a run that uses them. */
const WORDS: ReadonlyArray<readonly [term: string, used: RegExp, means: string]> = [
  ['position', /\bpositions?\b/i, 'The place number in a list. Counting starts at 0, so the first item is at position 0.'],
  ['stack', /\bstacks?\b/i, 'A pile, like plates. You add on top and take from the top.'],
  ['queue', /\bqueues?\b/i, 'A line of people. You join at the back and leave from the front.'],
  ['heap', /\bheaps?\b/i, 'A pile that always keeps the smallest (or biggest) item on top, ready to take.'],
  ['map', /\bmaps?\b/i, 'A notebook of pairs. Look up one half and you get the other at once.'],
  ['set', /\b(a|the|into|in) set\b/i, 'A bag that remembers what is in it, without repeats.'],
  ['node', /\bnodes?\b/i, 'One circle in the picture. It holds a value and is joined to others.'],
  ['root', /(?<!square |cube )\broots?\b(?! of (?:a|the) (?:number|value))/i, 'The top circle of a tree. Everything hangs from it.'],
  ['leaf', /\b(leaf|leaves)\b/i, 'A circle with nothing hanging below it.'],
  ['subtree', /\bsubtrees?\b/i, 'A circle together with everything hanging below it.'],
  ['edge', /\bedges?\b(?=[\s\S]*\b(?:nodes?|vert(?:ex|ices)|graph)\b)/i, 'A line joining two circles.'],
  ['subarray', /\bsub-?arrays?\b/i, 'A piece of the list with no gaps: neighbours only.'],
  ['subsequence', /\bsubsequences?\b/i, 'Some of the items, kept in their order. Skipping is allowed.'],
  ['window', /\bwindows?\b/i, 'The part of the list being looked at right now.'],
  ['prefix', /\bprefix(es)?\b/i, 'The beginning part, counted from the start.'],
  ['suffix', /\bsuffix(es)?\b/i, 'The ending part, counted up to the end.'],
  ['sorted', /\bsorted\b/i, 'In order, from smallest to biggest.'],
  ['recursion', /\brecurs/i, 'Solving a big problem by solving smaller copies of the same problem first.'],
  ['bit', /\bbits?\b/i, 'One switch that is on (1) or off (0). Numbers are stored as rows of switches.'],
  ['remainder', /\b(remainder|modulo|mod)\b/i, 'What is left over after dividing. 7 divided by 3 leaves 1.'],
  ['palindrome', /\bpalindrom/i, 'Reads the same forwards and backwards, like "level".'],
  ['anagram', /\banagram/i, 'The same letters in a different order.'],
  ['permutation', /\bpermutations?\b/i, 'One way of ordering all the items.'],
  ['trie', /\btries?\b/i, 'A tree of letters. Words that begin the same way share branches.'],
];

const SQL_WORDS: typeof WORDS = [
  ['table', /./, 'A grid of information, like a page in a notebook.'],
  ['row', /\brows?\b/i, 'One line of a table: one person, one order, one thing.'],
  ['column', /\bcolumns?\b/i, 'One kind of fact, such as a name or a price, for every row.'],
  ['join', /\b(join|joined|partners?)\b/i, 'Putting rows of two tables side by side when they belong together.'],
  ['group', /\bgroups?\b/i, 'Rows that share something, gathered so they can be counted or added up.'],
  ['NULL', /\bNULL\b|\bempty value\b/, 'An empty box: the value is missing or not known.'],
  ['helper table', /\bhelper table\b/i, 'A table made just for this question. It disappears afterwards.'],
];

/** The SQL words a run uses. */
export function sqlWordsUsed(texts: ReadonlyArray<string>): ReadonlyArray<readonly [string, string]> {
  return pick(SQL_WORDS, texts, 7);
}

export function wordsUsed(texts: ReadonlyArray<string>, most = 4): ReadonlyArray<readonly [string, string]> {
  return pick(WORDS, texts, most);
}

function pick(from: typeof WORDS, texts: ReadonlyArray<string>, most: number): ReadonlyArray<readonly [string, string]> {
  const all = texts.join(' ');
  return from.filter(([, used]) => used.test(all)).slice(0, most).map(([term, , means]) => [term, means] as const);
}

/** Programming spelling turned into everyday words. The facts are untouched. */
export function plain(text: string): string {
  return text
    .replace(/`/g, '')
    .replace(/(\d+) ([A-Za-z][\w -]*?)\(s\)/g, (_, n: string, w: string) => `${n} ${n === '1' ? w : `${w}s`}`)
    .replace(/\(s\)/g, 's')
    .replace(/ \(#\d+\)/g, '')
    .replace(/\bindices\b/g, 'positions')
    .replace(/\bindexes\b/g, 'positions')
    .replace(/\b([Ii])ndex\b/g, (_, i: string) => (i === 'I' ? 'Position' : 'position'))
    .replace(/\ban array\b/g, 'a list')
    .replace(/\barray(s?)\b/g, 'list$1')
    .replace(/(\bis|=) -?Infinity\b/g, '$1 not set yet')
    .replace(/\bMap\{\}|\bSet\{\}|\[\]/g, 'empty')
    .replace(/\b(?:Map|Set)\{([^}]*)\}/g, '$1')
    .replace(/\ba position\b/g, 'a position')
    .replace(/\ban position\b/g, 'a position')
    .replace(/\ban? null\b/g, 'an empty spot')
    .replace(/\bnulls\b/g, 'empty spots')
    .replace(/\bundefined\b/g, 'not set yet')
    .replace(/\bnull\b/g, 'nothing')
    .replace(/===/g, '=')
    .replace(/!==?/g, '≠')
    .replace(/\s+/g, ' ')
    .trim();
}
