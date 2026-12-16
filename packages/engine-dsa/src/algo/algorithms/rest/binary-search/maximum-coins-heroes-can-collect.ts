import type { Parsed } from '../../../types.js';
import { N, S, arrayViz, doocs, err, intList, leetcode, problem, randInt, restCredit, solveNote, tufPage } from '../kit.js';

interface In {
  readonly heroes: number[];
  readonly monsters: number[];
  readonly coins: number[];
}

const MAX = 8;

const header = solveNote(
  'returns, for every hero, the total coins of all monsters whose power is at most that hero\'s power',
  'heroes, monsters and coins',
  'A plain function is enough: the inputs are only read and one list comes back.',
  'Threshold totals: for each budget, the value of everything it can afford; for each level, the rewards it unlocks.',
);

const at = (v: unknown): number | null => (typeof v === 'number' ? v : null);

export const maximumCoinsHeroesCanCollect = problem<In, number[]>({
  id: 'maximum-coins-heroes-can-collect',
  title: 'Maximum Coins Heroes Can Collect',
  source: restCredit(557, 'Maximum Coins Heroes Can Collect', [
    tufPage('maximum-coins-heroes-can-collect', 'Maximum Coins Heroes Can Collect'),
    doocs(2838, 'Maximum Coins Heroes Can Collect'),
    leetcode('maximum-coins-heroes-can-collect', 2838, 'Maximum Coins Heroes Can Collect'),
  ]),
  family: 'search-sort',
  catalogueIds: ['t0557'],
  fields: [
    { name: 'heroes', label: 'Hero powers', hint: '1 to 8 whole numbers from 1 to 100, separated by commas.' },
    { name: 'monsters', label: 'Monster powers', hint: '1 to 8 whole numbers from 1 to 100, separated by commas.' },
    { name: 'coins', label: 'Coins per monster', hint: 'One whole number from 1 to 1000 for each monster, in the same order.' },
  ],
  limits: '1–8 heroes and 1–8 monsters, powers 1–100, coins 1–1000. (The original allows 100,000 of each with values up to 10⁹, so totals need 64-bit integers; eight keeps every search visible.)',
  parse(raw): Parsed<In> {
    const h = intList(raw['heroes'], 'heroes', { min: 1, max: MAX, lo: 1, hi: 100 });
    if (!h.ok) return h;
    const m = intList(raw['monsters'], 'monsters', { min: 1, max: MAX, lo: 1, hi: 100 });
    if (!m.ok) return m;
    const c = intList(raw['coins'], 'coins', { min: 1, max: MAX, lo: 1, hi: 1000 });
    if (!c.ok) return c;
    if (c.input.length !== m.input.length) return err('coins', `There are ${S(m.input.length)} monsters but ${S(c.input.length)} coin values; give one coin value per monster.`);
    return { ok: true, input: { heroes: h.input, monsters: m.input, coins: c.input } };
  },
  oracle({ heroes, monsters, coins }) {
    return heroes.map((h) => monsters.reduce((s, p, j) => (p <= h ? s + (coins[j] ?? 0) : s), 0));
  },
  format: (o) => `[${o.join(', ')}]`,
  pic(v, input) {
    if (Array.isArray(v['power'])) {
      const power = (v['power'] as unknown[]).filter((x): x is number => typeof x === 'number');
      const marks: Record<string, number> = {};
      const lo = at(v['lo']);
      const hi = at(v['hi']);
      const mid = at(v['mid']);
      if (lo !== null && lo < power.length) marks['lo'] = lo;
      if (hi !== null && hi < power.length) marks['hi'] = hi;
      if (mid !== null && mid < power.length) marks['mid'] = mid;
      const k = at(v['k']);
      if (lo === null && k !== null && k < power.length) marks['k'] = k;
      return arrayViz(power, { marks, highlight: mid !== null && mid < power.length ? [mid] : [], range: lo !== null && hi !== null && lo < hi ? [lo, hi - 1] : null });
    }
    const j = at(v['j']);
    const i = at(v['i']);
    const hero = i === null ? undefined : input.heroes[i];
    const beaten = hero === undefined ? [] : input.monsters.flatMap((p, k) => (p <= hero && (j === null || k <= j) ? [k] : []));
    return arrayViz(input.monsters, { marks: j !== null && j < input.monsters.length ? { j } : {}, highlight: beaten });
  },
  brute: {
    name: 'Every hero fights every monster',
    idea: 'For each hero, walk the whole list of monsters and add up the coins of every monster whose power is at most the hero\'s. Simple and clearly right, but n heroes times m monsters is n·m comparisons.',
    watch: ['i', 'j', 'total', 'ans'],
    listing: `function solve({ heroes, monsters, coins }) {
  const ans = [];
  for (let i = 0; i < heroes.length; i++) {
    let total = 0;
    for (let j = 0; j < monsters.length; j++) {
      if (monsters[j] <= heroes[i]) {
        total += coins[j];
      }
    }
    ans.push(total);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Starts the answer list, ans, empty.', 'One total per hero goes in, in the heroes\' order.', 'push adds each hero\'s total as it is finished.', 'Pre-sizing an array of n zeros would also work.', 'Collecting one result per query.'),
      N(3, 'Picks the next hero, i.', 'Every hero gets its own total, independent of the others.', 'i runs over every index of heroes.', 'Heroes do not use up monsters, so the order of heroes does not matter.', 'The outer loop of an all-pairs comparison.'),
      N(4, 'Starts this hero\'s coin total at 0.', 'Each hero counts from scratch.', 'total is reset for every hero.', 'Declaring it outside the loop would carry coins over between heroes.', 'Resetting an accumulator per query.'),
      N(5, 'Picks monster j for hero i to face.', 'Every monster might be beatable by this hero.', 'j runs over every index of monsters.', 'Stopping early is impossible because monsters are not sorted.', 'The inner loop of an all-pairs comparison.'),
      N(6, 'Checks whether hero i is at least as strong as monster j.', 'A hero beats a monster with power less than or equal to its own.', 'A single <= comparison; equal power counts as a win.', 'Using < would wrongly refuse ties.', 'A threshold test on one candidate.'),
      N(7, 'Adds monster j\'s coins to the hero\'s total.', 'The hero collects the coins of every monster it beats.', 'coins[j] belongs to the same index as monsters[j].', 'Counting monsters instead of coins answers a different question.', 'Summing values that pass a filter.'),
      N(10, 'Stores this hero\'s total in ans.', 'The hero has faced every monster, so the total is final.', 'push appends it at position i.', 'Writing ans[i] = total says the same thing.', 'Recording one query\'s answer.'),
      N(12, 'Returns the list of totals.', 'Every hero has been processed in input order.', 'ans has one entry per hero.', 'Returning only the largest total would answer a different question.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O(n·m)', space: 'O(1)', reason: 'Each of the n heroes compares itself with all m monsters; beyond the answer list only two counters are kept.' },
  },
  optimal: {
    name: 'Sort monsters, prefix sums, binary search per hero',
    idea: 'Sort the monsters by power and build running totals of their coins in that order. The monsters a hero beats are then a prefix of the sorted list, so one binary search for the first monster stronger than the hero says how long that prefix is, and the running total at that point is the hero\'s coins.',
    watch: ['order', 'power', 'pre', 'k', 'h', 'lo', 'hi', 'mid', 'ans'],
    listing: `function solve({ heroes, monsters, coins }) {
  const order = monsters.map((_, j) => j).sort((a, b) => monsters[a] - monsters[b]);
  const power = order.map((j) => monsters[j]);
  const pre = [0];
  for (let k = 0; k < order.length; k++) {
    pre.push(pre[k] + coins[order[k]]);
  }
  const ans = [];
  for (const h of heroes) {
    let lo = 0;
    let hi = power.length;
    while (lo < hi) {
      const mid = Math.floor((lo + hi) / 2);
      if (power[mid] <= h) {
        lo = mid + 1;
      } else {
        hi = mid;
      }
    }
    ans.push(pre[lo]);
  }
  return ans;
}`,
    notes: [
      header,
      N(2, 'Lists the monster indexes in order of power, order.', 'Sorting indexes keeps each monster tied to its own coins.', 'The indexes 0..m-1 are sorted by monsters[a] - monsters[b], a numeric comparison.', 'Sorting pairs [power, coins] works too; sorting monsters alone would lose the coins.', 'Sorting one array while keeping a second one aligned with it.'),
      N(3, 'Copies the powers in sorted order, power.', 'The binary search runs over this sorted list.', 'order.map looks up each monster\'s power.', 'Searching through order with monsters[order[mid]] avoids the copy but reads worse.', 'Building the sorted key array for a search.'),
      N(4, 'Starts the prefix sums with 0, pre.', 'pre[t] will be the coins of the t weakest monsters; zero monsters give zero coins.', 'The leading 0 makes pre one longer than the monster list.', 'Without the leading 0 every lookup would need a "minus one" and a special case.', 'The usual shape of a prefix-sum array.'),
      N(5, 'Walks the monsters in sorted order, k.', 'Each step extends the running coin total by one monster.', 'k runs over every position of order.', 'reduce could build the same totals but hides the steps.', 'Building prefix sums in one pass.'),
      N(6, 'Appends the total coins of the k + 1 weakest monsters.', 'A hero who beats the first t monsters collects exactly pre[t].', 'Previous total plus the coins of the monster at sorted position k.', 'Recomputing a sum for each hero would bring back the n·m cost.', 'Turning a list into running totals.'),
      N(8, 'Starts the answer list, ans, empty.', 'One total per hero goes in, in the heroes\' order.', 'push adds each hero\'s total as it is found.', 'Sorting the heroes too allows a two-pointer sweep instead of binary searches.', 'Collecting one result per query.'),
      N(9, 'Takes the next hero\'s power, h.', 'Each hero is answered on its own with one search.', 'for...of hands over the powers in input order.', 'An index loop is the same walk with more noise.', 'Answering queries one by one.'),
      N(10, 'Opens the search range at the left end, lo = 0.', 'The answer, how many monsters the hero beats, is between 0 and m.', 'lo is the smallest count still possible.', 'Starting at -1 suits a different loop shape.', 'Opening a lower-bound style binary search.'),
      N(11, 'Closes the search range at m, hi.', 'The hero might beat every monster, so m must be a possible answer.', 'hi is one past the last index (a half-open range).', 'Using m - 1 would make "beats all" unreachable.', 'A half-open binary search range [lo, hi).'),
      N(12, 'Keeps halving while the range is not empty.', 'When lo meets hi, it is the first position whose monster is too strong.', 'lo < hi is tested before each pass.', 'lo <= hi suits a closed range with a different update.', 'The loop of an upper-bound search.'),
      N(13, 'Picks the middle position, mid.', 'Checking the middle rules out half of the range.', 'Rounded down so mid is always a valid index below hi.', 'lo + ((hi - lo) >> 1) avoids overflow in fixed-width languages.', 'The midpoint of a binary search.'),
      N(14, 'Checks whether the hero beats the monster at mid.', 'If it does, it also beats every weaker monster before mid.', 'power is sorted, so <= splits it into "beaten" then "too strong".', 'Using < would treat equal power as a loss.', 'The monotone test of an upper-bound search.'),
      N(15, 'Moves lo past mid.', 'The hero beats at least mid + 1 monsters.', 'lo becomes mid + 1.', 'lo = mid could loop forever when hi = lo + 1.', 'Discarding the left half of the range.'),
      N(17, 'Moves hi down to mid.', 'The monster at mid is too strong, so the answer is at most mid.', 'hi becomes mid, keeping mid as a candidate boundary.', 'hi = mid - 1 would skip the boundary itself in a half-open range.', 'Discarding the right half of the range.'),
      N(20, 'Stores the hero\'s coins, pre[lo].', 'lo monsters are beatable, and pre[lo] is their coin total.', 'One lookup in the prefix sums.', 'Adding up coins here again would undo the saving.', 'Answering a range-sum query with a prefix array.'),
      N(22, 'Returns the list of totals.', 'Every hero has been answered in input order.', 'ans has one entry per hero.', 'Returning a map from power to coins would lose the order.', 'Finishing a batch of queries.'),
    ],
    complexity: { time: 'O((m + n) log m)', space: 'O(m)', reason: 'Sorting the monsters costs O(m log m); each of the n heroes then does one O(log m) binary search. The sorted copy and the prefix sums take O(m) memory.' },
  },
  teaching: {
    statement: 'There are n heroes and m monsters. Hero i has power heroes[i]; monster j has power monsters[j] and carries coins[j] coins. A hero defeats every monster whose power is less than or equal to its own, and collects that monster\'s coins. Each hero fights alone, and monsters are not used up: every hero faces all of them. Return a list with the total coins each hero collects, in the heroes\' order.',
    inputFormat: 'heroes: hero powers. monsters: monster powers. coins: the coins each monster carries, one per monster in the same order.',
    outputFormat: 'A list of n whole numbers: the coins hero 0, hero 1, … collect.',
    intuition: 'Line the monsters up from weakest to strongest. Whatever a hero beats is then a run at the front of that line. Keep running coin totals along the line, and each hero only needs to find where its run ends.',
    bruteForce: 'Every hero checks every monster: O(n·m) time, O(1) extra memory.',
    optimal: 'Sort monsters by power, build prefix sums of their coins, and binary search each hero\'s cut-off: O((m + n) log m) time, O(m) memory.',
    edgeCases: ['One hero and one monster of equal power → the hero wins (ties count).', 'A hero weaker than every monster → 0 coins.', 'A hero stronger than every monster → all the coins.', 'Several monsters with the same power → all of them are beaten together.', 'Up to 10⁵ monsters with 10⁹ coins each → totals exceed 32-bit integers; use 64-bit.'],
    mistakes: ['Sorting the monster powers without moving their coins with them.', 'Searching with < instead of <=, so a hero loses to a monster of equal power.', 'Summing in 32-bit integers when totals can reach 10¹⁴.'],
    hints: ['If the monsters were sorted by power, what shape would the set of monsters one hero beats have?', 'How can you get the sum of the first t numbers of a list in O(1)?'],
    interview: 'State that monsters are shared, not consumed, so each hero is an independent query. Then sort + prefix sums + binary search; mention the alternative of sorting heroes as well and sweeping with two pointers, and the 64-bit totals.',
  },
  examples: [
    { name: 'Three heroes, four monsters', raw: { heroes: '4, 9, 1', monsters: '3, 8, 5, 2', coins: '10, 40, 7, 1' }, why: 'Hero 4 beats the monsters of power 3 and 2 (11 coins), hero 9 beats all (58), hero 1 beats none (0).' },
    { name: 'Equal power counts as a win', raw: { heroes: '6', monsters: '6', coins: '25' }, why: 'Smallest input: one hero, one monster of the same power, and the tie goes to the hero.' },
    { name: 'Repeated powers', raw: { heroes: '5, 5, 2', monsters: '5, 2, 5, 7', coins: '3, 4, 6, 100' }, why: 'Both monsters of power 5 fall together; the two heroes of power 5 get the same 13 coins and hero 2 gets 4.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, MAX);
    const m = randInt(rand, 1, MAX);
    const top = rand() < 0.5 ? 10 : 100;
    const list = (len: number, hi: number): string => Array.from({ length: len }, () => randInt(rand, 1, hi)).join(', ');
    return { heroes: list(n, top), monsters: list(m, top), coins: list(m, 1000) };
  },
});
