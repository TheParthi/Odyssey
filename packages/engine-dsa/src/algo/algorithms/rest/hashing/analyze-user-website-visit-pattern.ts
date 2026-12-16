import type { Parsed } from '../../../types.js';
import { hashViz } from '../../basics/kit.js';
import { N, S, doocs, err, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly username: string[];
  readonly timestamp: number[];
  readonly website: string[];
}

const MAX_VISITS = 8;
const MAX_T = 100;
const MAX_NAME = 5;
const USERS = ['ann', 'bob', 'cy'];
const SITES = ['a', 'b', 'home', 'shop'];

const header = solveNote(
  'returns the three-website pattern followed by the most users, choosing the alphabetically smallest on a tie',
  'username, timestamp and website, three lists describing the same visits',
  'A plain function fits: the visit log goes in and one pattern comes out.',
  'Mining logs for the most common ordered path: click funnels, navigation flows, repeated user journeys.',
);

function parseVisits(raw: string | undefined): Parsed<In> {
  const lines = (raw ?? '')
    .split(/[\n;]+/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  if (lines.length < 3) return err('visits', 'Enter at least three visits as "user timestamp website", one per line (or separated by ;).');
  if (lines.length > MAX_VISITS) return err('visits', `${S(lines.length)} visits is over the limit of ${S(MAX_VISITS)}.`);
  const username: string[] = [];
  const timestamp: number[] = [];
  const website: string[] = [];
  const word = new RegExp(`^[a-z]{1,${S(MAX_NAME)}}$`);
  for (const [i, line] of lines.entries()) {
    const parts = line.split(/[\s,]+/).filter((p) => p.length > 0);
    const at = `Visit ${S(i + 1)} ("${line}")`;
    if (parts.length !== 3) return err('visits', `${at} needs a user, a timestamp and a website.`);
    const [u, ts, w] = parts as [string, string, string];
    if (!word.test(u)) return err('visits', `${at}: the user must be 1 to ${S(MAX_NAME)} lowercase letters.`);
    if (!/^\d+$/.test(ts) || Number(ts) > MAX_T) return err('visits', `${at}: the timestamp must be a whole number from 0 to ${S(MAX_T)}.`);
    if (!word.test(w)) return err('visits', `${at}: the website must be 1 to ${S(MAX_NAME)} lowercase letters.`);
    if (timestamp.includes(Number(ts))) return err('visits', `${at}: timestamp ${ts} is already used; every visit needs its own time.`);
    username.push(u);
    timestamp.push(Number(ts));
    website.push(w);
  }
  if (!username.some((u) => username.filter((x) => x === u).length >= 3)) return err('visits', 'At least one user needs three or more visits, or no pattern exists.');
  return { ok: true, input: { username, timestamp, website } };
}

/** Each user's visits in time order. */
function visitsByUser(input: In): Map<string, string[]> {
  const idx = input.username.map((_, i) => i).sort((a, b) => (input.timestamp[a] ?? 0) - (input.timestamp[b] ?? 0));
  const m = new Map<string, string[]>();
  for (const i of idx) m.set(input.username[i] ?? '', [...(m.get(input.username[i] ?? '') ?? []), input.website[i] ?? '']);
  return m;
}

function userTable(v: Readonly<Record<string, unknown>>): Array<readonly [string, string]> {
  const by = v['byUser'] instanceof Map ? (v['byUser'] as Map<string, string[]>) : new Map<string, string[]>();
  return [...by].map(([u, sites]) => [u, sites.join(' → ')] as const);
}

export const analyzeUserWebsiteVisitPattern = problem<In, string[]>({
  id: 'analyze-user-website-visit-pattern',
  title: 'Analyze User Website Visit Pattern',
  source: restCredit(339, 'Analyze User Website Visit Pattern', [
    tufPage('analyze-user-website-visit-pattern', 'Analyze User Website Visit Pattern'),
    doocs(1152, 'Analyze User Website Visit Pattern'),
    leetcode('analyze-user-website-visit-pattern', 1152, 'Analyze User Website Visit Pattern'),
  ]),
  family: 'hashing',
  catalogueIds: ['t0339'],
  fields: [
    {
      name: 'visits',
      label: 'Visits',
      hint: `One visit per line (or separated by ;): "user timestamp website". Names of 1 to ${S(MAX_NAME)} lowercase letters, timestamps 0 to ${S(MAX_T)}, all different. 3 to ${S(MAX_VISITS)} visits; some user needs at least three.`,
      multiline: true,
    },
  ],
  limits: `3–${S(MAX_VISITS)} visits; names 1–${S(MAX_NAME)} lowercase letters; distinct timestamps 0–${S(MAX_T)}. (The original allows 50 visits, names of 10 letters and timestamps up to 10⁹.)`,
  parse: (raw) => parseVisits(raw['visits']),
  oracle(input) {
    const by = visitsByUser(input);
    const sites = [...new Set(input.website)].sort();
    const follows = (seq: string[], p: string[]): boolean => {
      let at = 0;
      for (const s of seq) if (at < p.length && s === p[at]) at++;
      return at === p.length;
    };
    let best: string[] = [];
    let bestScore = 0;
    for (const x of sites) {
      for (const y of sites) {
        for (const z of sites) {
          const p = [x, y, z];
          const score = [...by.values()].filter((seq) => follows(seq, p)).length;
          if (score > bestScore) {
            best = p;
            bestScore = score;
          }
        }
      }
    }
    return best;
  },
  format: (o) => JSON.stringify(o),
  pic(v, input) {
    const score = v['score'] instanceof Map ? (v['score'] as Map<string, number>) : null;
    const table = score !== null && score.size > 0 ? [...score].map(([k, s]) => [k, `${S(s)} user(s)`] as const) : userTable(v);
    const i = typeof v['i'] === 'number' ? v['i'] : null;
    const key = typeof v['key'] === 'string' ? v['key'] : null;
    const best = typeof v['best'] === 'string' && v['best'] !== '' ? v['best'] : null;
    const hot = key ?? best;
    return hashViz(input.timestamp, table, i, hot, hot === null || score === null ? null : score.has(hot));
  },
  brute: {
    name: 'Score every candidate by matching it against every user',
    idea: 'Group the visits by user in time order. Every three-visit pattern a user followed is a candidate; for each candidate, walk every user\'s visits and count the users who follow it in order. Keep the highest score, alphabetically smallest on ties. A candidate can be scored many times over.',
    watch: ['i', 'byUser', 'a', 'b', 'c', 'pattern', 'step', 's', 'best', 'bestScore'],
    pic(v, input) {
      const pattern = Array.isArray(v['pattern']) ? (v['pattern'] as string[]).join(' ') : null;
      const i = typeof v['i'] === 'number' ? v['i'] : null;
      return hashViz(input.timestamp, userTable(v), i, pattern, null);
    },
    listing: `function solve({ username, timestamp, website }) {
  const order = username.map((_, i) => i).sort((a, b) => timestamp[a] - timestamp[b]);
  const byUser = new Map();
  for (const i of order) {
    if (!byUser.has(username[i])) {
      byUser.set(username[i], []);
    }
    byUser.get(username[i]).push(website[i]);
  }
  let best = null;
  let bestScore = 0;
  for (const sites of byUser.values()) {
    for (let a = 0; a < sites.length; a++) {
      for (let b = a + 1; b < sites.length; b++) {
        for (let c = b + 1; c < sites.length; c++) {
          const pattern = [sites[a], sites[b], sites[c]];
          let s = 0;
          for (const other of byUser.values()) {
            let step = 0;
            for (const site of other) {
              if (step < 3 && site === pattern[step]) {
                step++;
              }
            }
            if (step === 3) {
              s++;
            }
          }
          if (s > bestScore || (s === bestScore && pattern.join(' ') < best.join(' '))) {
            best = pattern;
            bestScore = s;
          }
        }
      }
    }
  }
  return best;
}`,
    notes: [
      header,
      N(2, 'Lists the visit indices in time order, as order.', 'A pattern is about the order in which a user visited sites, so visits must be read by time.', 'map makes the list 0..n-1; sort with timestamp[a] - timestamp[b] puts the earliest first.', 'Sorting the three lists together would mean zipping and unzipping them.', 'Ordering parallel arrays through a sorted index list.'),
      N(3, 'Creates the map byUser from a user to their websites in time order.', 'Patterns are taken from, and checked against, one user\'s own history.', 'A Map keyed by user name, holding a list of sites.', 'A plain object works the same for these keys.', 'Grouping records by key with a hash map.'),
      N(4, 'Takes the next visit index i in time order.', 'Appending in time order keeps each user\'s list sorted by time.', 'for…of over the sorted index list.', 'Walking the raw lists would put each user\'s sites in input order instead.', 'Visiting records in a chosen order.'),
      N(5, 'Checks whether this user has no list yet.', 'The first visit of a user needs an empty list to append to.', 'has asks the map whether the name is a key.', 'get(...) ?? [] followed by set does the same in one line.', 'Creating a group on first sight.'),
      N(6, 'Starts an empty list for this user.', 'Their first visit is about to be added.', 'set stores a fresh array under the user\'s name.', 'Creating all lists up front would need a separate pass over the names.', 'Creating a group on first sight.'),
      N(8, 'Appends this visit\'s website to the user\'s list.', 'The list must hold every site the user visited, oldest first.', 'get returns the user\'s array and push adds the site at the end.', 'Storing [time, site] pairs and sorting each list later also works.', 'Filling groups while scanning records.'),
      N(10, 'Starts best as null: no pattern chosen yet.', 'The first candidate scored will replace it.', 'null stands for "nothing yet"; it is never compared, as the first score always beats 0.', 'Starting with an empty list would need care in the tie comparison.', 'Keeping a best candidate with a sentinel.'),
      N(11, 'Starts bestScore at 0.', 'Any real candidate is followed by at least its own user, so it scores at least 1.', 'A plain number variable.', 'Starting at -1 works too but is not needed.', 'Keeping a running maximum.'),
      N(12, 'Takes the next user\'s site list, sites.', 'Candidates are drawn from what users actually did.', 'values() walks the map\'s lists in insertion order.', 'Trying every triple of all distinct sites would also cover patterns nobody followed.', 'Drawing candidates from real data.'),
      N(13, 'Picks a, the position of the first site of the candidate.', 'Any visit can start a pattern.', 'a runs over every position of the user\'s list.', 'Recursion choosing three positions is the general form.', 'Choosing three positions in order.'),
      N(14, 'Picks b, a later position for the second site.', 'The second site must come after the first in time.', 'b runs from a + 1.', 'Letting b equal a would reuse one visit twice.', 'Choosing three positions in order.'),
      N(15, 'Picks c, a later position for the third site.', 'The third site must come after the second.', 'c runs from b + 1.', 'Letting c equal b would reuse one visit twice.', 'Choosing three positions in order.'),
      N(16, 'Builds the candidate pattern from the three chosen sites.', 'This is the ordered triple to be scored.', 'An array of the sites at positions a, b and c.', 'A joined string key would be cheaper to compare but harder to read here.', 'Forming a candidate before scoring it.'),
      N(17, 'Starts the candidate\'s score s at 0.', 'Each user who follows the pattern adds one.', 'A plain counter, reset for every candidate.', 'Caching scores of repeated candidates would avoid rescoring (the optimal idea).', 'Scoring a candidate from scratch.'),
      N(18, 'Takes the next user\'s site list, other.', 'Every user, including the one the candidate came from, may follow it.', 'values() walks every user\'s list.', 'Skipping the source user and adding 1 saves a little work but adds a special case.', 'Checking a candidate against every record.'),
      N(19, 'Starts step at 0: no site of the pattern matched yet.', 'step counts how much of the pattern this user has followed so far.', 'A plain counter from 0 to 3.', 'indexOf from the last match position does the same with more bookkeeping.', 'Greedy subsequence matching.'),
      N(20, 'Takes the user\'s next visited site, in time order.', 'Matching must respect the order of visits.', 'for…of over the user\'s sites.', 'Stopping early once step reaches 3 would save a few passes.', 'Scanning a sequence for a subsequence.'),
      N(21, 'Checks whether this site is the next site the pattern needs.', 'Matching each pattern site at its earliest chance never misses a valid order.', 'step < 3 guards against reading past the pattern; && stops at the first false test.', 'Trying every way to match, not just the earliest, is correct but far slower.', 'The greedy test of subsequence matching.'),
      N(22, 'Advances to the next site of the pattern.', 'One more pattern site has been matched in order.', 'step grows by one.', 'Recording the matched position would let a picture show the match.', 'Advancing a greedy match.'),
      N(25, 'Checks whether the user matched all three sites.', 'Only a full match means the user followed the pattern.', 'step equals 3 after three advances.', 'Comparing with pattern.length is the same for length 3.', 'Deciding a subsequence match.'),
      N(26, 'Counts this user for the candidate.', 'The user visited the three sites in this order.', 's grows by one, at most once per user.', 'Counting matches instead of users would overcount repeat visitors.', 'Counting the records a candidate fits.'),
      N(29, 'Checks whether this candidate beats the best: higher score, or equal score and alphabetically smaller.', 'The answer is the top score, with ties broken by the smallest pattern.', 'Joining with a space compares the sites in turn, since a space sorts before every letter.', 'Comparing the three sites one by one avoids the joins but takes more code.', 'Keeping the best candidate under a two-part order.'),
      N(30, 'Makes this candidate the best so far.', 'It wins on score or on the alphabetical tie-break.', 'A plain assignment of the pattern array.', 'Storing only the joined key would also work.', 'Updating a running best.'),
      N(31, 'Records the best score.', 'Later candidates are compared with it.', 'A plain assignment.', 'Recomputing the best\'s score on demand would repeat work.', 'Updating a running maximum.'),
      N(37, 'Returns the winning pattern.', 'Every candidate has been scored.', 'best holds the three sites in order.', 'Returning the score too would answer a bigger question.', 'The end of an exhaustive search.'),
    ],
    complexity: { time: 'O(n⁴)', space: 'O(n)', reason: 'Up to O(n³) candidates, each checked against all n visits; besides the grouped lists, only one candidate is stored at a time.' },
  },
  optimal: {
    name: 'Collect each user\'s patterns in a set, count them in a map',
    idea: 'Group visits by user in time order. For each user, put every three-visit pattern they followed into a set, so repeats from the same user count once. Then add one to each of those patterns in a shared score map. Finally pick the highest score, alphabetically smallest on ties.',
    watch: ['i', 'byUser', 'sites', 'mine', 'key', 's', 'score', 'best', 'bestScore'],
    listing: `function solve({ username, timestamp, website }) {
  const order = username.map((_, i) => i).sort((a, b) => timestamp[a] - timestamp[b]);
  const byUser = new Map();
  for (const i of order) {
    if (!byUser.has(username[i])) {
      byUser.set(username[i], []);
    }
    byUser.get(username[i]).push(website[i]);
  }
  const score = new Map();
  for (const sites of byUser.values()) {
    const mine = new Set();
    for (let a = 0; a < sites.length; a++) {
      for (let b = a + 1; b < sites.length; b++) {
        for (let c = b + 1; c < sites.length; c++) {
          mine.add(sites[a] + ' ' + sites[b] + ' ' + sites[c]);
        }
      }
    }
    for (const key of mine) {
      score.set(key, (score.get(key) ?? 0) + 1);
    }
  }
  let best = '';
  let bestScore = 0;
  for (const [key, s] of score) {
    if (s > bestScore || (s === bestScore && key < best)) {
      best = key;
      bestScore = s;
    }
  }
  return best.split(' ');
}`,
    notes: [
      header,
      N(2, 'Lists the visit indices in time order, as order.', 'A pattern is about the order in which a user visited sites, so visits must be read by time.', 'map makes the list 0..n-1; sort with timestamp[a] - timestamp[b] puts the earliest first.', 'Sorting the three lists together would mean zipping and unzipping them.', 'Ordering parallel arrays through a sorted index list.'),
      N(3, 'Creates the map byUser from a user to their websites in time order.', 'Each user\'s patterns come only from their own history.', 'A Map keyed by user name, holding a list of sites.', 'A plain object works the same for these keys.', 'Grouping records by key with a hash map.'),
      N(4, 'Takes the next visit index i in time order.', 'Appending in time order keeps each user\'s list sorted by time.', 'for…of over the sorted index list.', 'Walking the raw lists would put each user\'s sites in input order instead.', 'Visiting records in a chosen order.'),
      N(5, 'Checks whether this user has no list yet.', 'The first visit of a user needs an empty list to append to.', 'has asks the map whether the name is a key.', 'get(...) ?? [] followed by set does the same in one line.', 'Creating a group on first sight.'),
      N(6, 'Starts an empty list for this user.', 'Their first visit is about to be added.', 'set stores a fresh array under the user\'s name.', 'Creating all lists up front would need a separate pass over the names.', 'Creating a group on first sight.'),
      N(8, 'Appends this visit\'s website to the user\'s list.', 'The list must hold every site the user visited, oldest first.', 'get returns the user\'s array and push adds the site at the end.', 'Storing [time, site] pairs and sorting each list later also works.', 'Filling groups while scanning records.'),
      N(10, 'Creates the map score from a pattern to how many users followed it.', 'Counting each pattern once per user gives its score directly.', 'A Map keyed by the pattern joined with spaces.', 'An array key would not work: two equal arrays are different Map keys.', 'Counting by key with a hash map.'),
      N(11, 'Takes the next user\'s site list, sites.', 'Each user contributes the patterns they followed.', 'values() walks the map\'s lists in insertion order.', 'Walking entries would also give the name, which is not needed here.', 'Processing one group at a time.'),
      N(12, 'Creates the set mine for this user\'s patterns.', 'A user may follow the same pattern in several ways but counts once.', 'A Set keeps each joined pattern only once.', 'Adding straight into score would overcount users with repeated visits.', 'Deduplicating per group before counting.'),
      N(13, 'Picks a, the position of the first site.', 'Any visit can start a pattern.', 'a runs over every position of the user\'s list.', 'Recursion choosing three positions is the general form.', 'Choosing three positions in order.'),
      N(14, 'Picks b, a later position for the second site.', 'The second site must come after the first in time.', 'b runs from a + 1.', 'Letting b equal a would reuse one visit twice.', 'Choosing three positions in order.'),
      N(15, 'Picks c, a later position for the third site.', 'The third site must come after the second.', 'c runs from b + 1.', 'Letting c equal b would reuse one visit twice.', 'Choosing three positions in order.'),
      N(16, 'Adds the pattern of positions a, b, c to the user\'s set.', 'This is one ordered triple the user followed.', 'The three sites are joined with spaces into one string key.', 'Joining with a letter could merge different patterns; a space cannot occur in a name.', 'Encoding a tuple as a hashable string.'),
      N(20, 'Takes the next distinct pattern key of this user.', 'Each of the user\'s patterns gains one follower.', 'for…of over the set.', 'Spreading the set into an array first adds nothing.', 'Merging a group\'s results into a global count.'),
      N(21, 'Adds one to the score of key.', 'One more user followed this pattern.', 'get with ?? 0, plus one, then set.', 'Keeping a list of users per pattern would allow ties to be explained, at more memory.', 'Building a frequency map.'),
      N(24, 'Starts best as the empty string: no pattern chosen yet.', 'The first scored pattern will replace it.', 'An empty key; any real score beats bestScore 0 before it is compared.', 'null would need a special case in the string comparison.', 'Keeping a best candidate with a sentinel.'),
      N(25, 'Starts bestScore at 0.', 'Every pattern in the map has at least one follower.', 'A plain number variable.', 'Sorting all entries by score and key would also find the winner, in O(p log p).', 'Keeping a running maximum.'),
      N(26, 'Takes the next pattern key and its score s.', 'Every pattern must be compared to find the winner.', 'for…of over the map gives [key, value] pairs.', 'Reduce over the entries says the same in one expression.', 'A single pass to pick a maximum.'),
      N(27, 'Checks whether this pattern beats the best: higher score, or equal and alphabetically smaller.', 'The answer is the top score, with ties broken by the smallest pattern.', 'Keys compare like the site lists, because a space sorts before every letter.', 'Splitting both keys and comparing site by site is safer when names may hold any character.', 'Keeping the best candidate under a two-part order.'),
      N(28, 'Makes this pattern the best so far.', 'It wins on score or on the tie-break.', 'A plain assignment of the key.', 'Storing the split list instead would mean splitting every candidate.', 'Updating a running best.'),
      N(29, 'Records the best score.', 'Later patterns are compared with it.', 'A plain assignment.', 'Looking the score up again from the map would also work.', 'Updating a running maximum.'),
      N(32, 'Returns the winning pattern as a list of three sites.', 'The answer must be a list, not a joined key.', 'split(\' \') turns the key back into its three names.', 'Keeping the sites as an array alongside the key avoids the split.', 'Decoding a string key back into a tuple.'),
    ],
    complexity: { time: 'O(n³)', space: 'O(n³)', reason: 'A user with u visits has at most u³/6 patterns, so all users together produce O(n³) keys, each added and counted in O(1) on average; the score map can hold that many keys.' },
  },
  teaching: {
    statement: 'A log records visits: who (a user name), when (a timestamp; no two visits share one) and where (a website). A pattern is an ordered list of three websites, which may repeat. A user follows a pattern if they visited its first site, later its second and later still its third, with other visits allowed in between. The score of a pattern is how many different users follow it. Return the pattern with the highest score; if several tie, return the alphabetically smallest (compare the first sites, then the second, then the third).',
    inputFormat: 'visits: lines of "user timestamp website", lowercase names, different timestamps in any order. At least one user has three or more visits.',
    outputFormat: 'A list of three website names.',
    intuition: 'Only a user\'s own visits, in time order, decide which patterns they follow. Listing every ordered triple of each user\'s visits, once per user, and counting the triples across users gives every score at once.',
    bruteForce: 'Take each triple a user followed as a candidate and check it against every user with a greedy subsequence match: about O(n⁴) time.',
    optimal: 'Per user, a set of their triples; across users, a map counting them; then the best key: O(n³) time and memory.',
    edgeCases: ['A user who follows a pattern in two different ways still counts once.', 'A pattern may repeat a site, such as a → a → a.', 'Ties on score are broken alphabetically, site by site.', 'One-letter users and sites are allowed.', 'Users with fewer than three visits add no patterns.'],
    mistakes: ['Counting a pattern twice for one user.', 'Forgetting to sort the visits by time before grouping.', 'Requiring the three visits to be back to back, instead of in order with gaps allowed.', 'Breaking ties by insertion order instead of alphabetically.'],
    hints: ['Which visits can possibly make one user follow a pattern?', 'How do you make sure a user adds at most one to a pattern\'s score?'],
    interview: 'Clarify "in order, not necessarily consecutive" and the tie rule. With at most 50 visits, enumerating each user\'s triples is fine. Use a tuple or joined key with a separator that cannot appear in names.',
  },
  examples: [
    {
      name: 'Two users share a pattern',
      raw: { visits: 'ann 1 home\nbob 2 home\nann 3 shop\nbob 4 blog\nann 5 cart\nbob 6 shop\ncy 7 home\nbob 8 cart' },
      why: 'Both ann and bob follow home → shop → cart (bob with a blog visit in between); cy has one visit and adds nothing.',
    },
    { name: 'Tie broken alphabetically', raw: { visits: 'u 1 b\nu 2 a\nu 3 c\nu 4 a' }, why: 'Every pattern of the single user scores 1, so the alphabetically smallest, a → c → a, wins.' },
    { name: 'One-letter names, one site repeated', raw: { visits: 'x 5 a\nx 6 a\nx 7 a' }, why: 'The smallest names; the only pattern repeats one site: a → a → a.' },
    {
      name: 'A user counts once',
      raw: { visits: 'p 1 a\np 2 a\np 3 b\np 4 b\nq 5 a\nq 6 b\nq 7 b' },
      why: 'p follows a → a → b in two ways; counted twice it would tie with a → b → b and win. Counted once, a → b → b (p and q) wins.',
    },
  ],
  generate(rand) {
    const n = randInt(rand, 3, MAX_VISITS);
    const times: number[] = [];
    while (times.length < n) {
      const t = randInt(rand, 0, rand() < 0.5 ? 20 : MAX_T);
      if (!times.includes(t)) times.push(t);
    }
    const first = USERS[randInt(rand, 0, USERS.length - 1)] ?? 'ann';
    const lines = times.map((t, k) => {
      const u = k < 3 ? first : (USERS[randInt(rand, 0, USERS.length - 1)] ?? 'ann');
      return `${u} ${S(t)} ${SITES[randInt(rand, 0, SITES.length - 1)] ?? 'a'}`;
    });
    return { visits: lines.join('\n') };
  },
});
