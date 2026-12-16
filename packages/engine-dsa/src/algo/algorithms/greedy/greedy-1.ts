import { err, intList, intValue, randInt } from '../../inputs.js';
import type { AlgorithmDef, Approach, LineNote } from '../../types.js';
import { arrayViz } from '../../viz.js';
import { N, credit } from '../maths/kit.js';

/**
 * The Odyssey sheet's first greedy step (positions 253–258). Each brute approach tries every
 * order or every choice (or a plainly slower scan); each optimal approach is the greedy rule, and
 * its teaching says why taking the locally best choice can never lose the best answer.
 */

const S = String;
const all = (n: number) => Array.from({ length: n }, (_, k) => k);

const fnNote = (does: string, fields: string): LineNote =>
  N(
    1,
    `Declares solve, which ${does}.`,
    'The playground and the tests call solve with the parsed input object.',
    `The input object is destructured so ${fields} can be used by name.`,
    'A plain function keeps the idea visible; a class would add nothing here.',
    'Any small greedy routine over a short list of numbers.',
  );

const listOf = (xs: ReadonlyArray<number>) => (xs.length === 0 ? '(none)' : xs.join(', '));

// ───────────────────────────── 253 · Assign Cookies ─────────────────────────────

export interface CookiesIn {
  readonly greed: number[];
  readonly cookies: number[];
}

const cookiesBrute: Approach<CookiesIn, number> = {
  key: 'brute',
  name: 'Search all cookies for each child',
  idea: 'Take the children from least to most greedy, and for each one scan every cookie to find the smallest unused cookie that is big enough. It is correct, but every child rescans the whole cookie list, so it costs n × m comparisons instead of one shared walk.',
  listing: `function solve({ greed, cookies }) {
  const g = greed.slice().sort((a, b) => a - b);
  const used = cookies.map(() => false);
  let fed = 0;
  for (const need of g) {
    let pick = -1;
    for (let k = 0; k < cookies.length; k++) {
      if (!used[k] && cookies[k] >= need && (pick === -1 || cookies[k] < cookies[pick])) {
        pick = k;
      }
    }
    if (pick !== -1) {
      used[pick] = true;
      fed++;
    }
  }
  return fed;
}`,
  syntaxLines: [10, 11, 15, 16, 18],
  notes: [
    fnNote('returns how many children can be given a cookie that satisfies them', 'greed and cookies'),
    N(2, 'Sorts a copy of the greed values from smallest to largest.', 'The least greedy children are served first, so cheap cookies are not wasted on greedy ones.', 'slice() copies, and the comparator a − b sorts numbers in ascending order.', 'Serving children in the given order can waste a big cookie on an easy child.', 'Greedy matching where the easiest demand goes first.'),
    N(3, 'Marks every cookie as not yet handed out.', 'A cookie can be given to one child only, so the scan must skip used ones.', 'map builds a list of false values, one per cookie.', 'Sorting the cookies too would avoid the flags (the optimal approach).', 'Tracking which items of a pool are already taken.'),
    N(4, 'Starts the count of satisfied children at zero.', 'The answer is the number of children who receive a big enough cookie.', 'A plain counter that grows by one per successful match.', 'Collecting the pairs in a list works but only the count is asked.', 'Counting successful matches.'),
    N(5, 'Takes the children one by one, least greedy first.', 'Each child either gets the smallest cookie that fits or goes without.', 'for...of walks the sorted copy g, giving each greed value as need.', 'An index loop works the same; for...of reads more plainly here.', 'Processing demands in sorted order.'),
    N(6, 'Starts this child with no cookie chosen (pick = −1).', 'The scan below looks for the best cookie and needs a "none yet" value.', '−1 is never a valid index, so it safely means "nothing found".', 'Using null works too; −1 keeps the variable a number.', 'Searching for a best candidate by index.'),
    N(7, 'Scans every cookie in the original order.', 'The cookies are not sorted, so any of them could be the smallest one that fits.', 'k runs over every index of the cookies list.', 'Sorting the cookies once would remove this whole inner scan.', 'Linear search for a best candidate.'),
    N(8, 'Checks the cookie is unused, big enough, and smaller than the best found so far.', 'The smallest cookie that fits keeps every larger cookie for greedier children.', 'Three tests joined with &&; the last one accepts the first fit or a smaller fit.', 'Taking the first cookie that fits could waste a large cookie.', 'Finding the smallest item that still meets a need.'),
    N(9, 'Records cookie k as the best fit so far.', 'It fits and is smaller than any earlier fit.', 'A plain assignment of the index to pick.', 'Storing the size alone would lose which cookie to mark used.', 'Running best candidate by index.'),
    N(12, 'Checks whether any cookie fitted this child.', 'A child with no fitting cookie simply goes without.', 'pick stays −1 only when the scan found nothing.', 'Breaking out of the loop here would also be correct, since greedier children fare no better.', 'Acting only when a search succeeded.'),
    N(13, 'Marks the chosen cookie as handed out.', 'It must never be given to a second child.', 'used[pick] = true flips its flag.', 'Removing it from the list works too but shifts the other cookies.', 'Consuming an item from a pool.'),
    N(14, 'Counts one more satisfied child.', 'This child received a cookie at least as big as its greed.', 'fed++ adds one to the counter.', 'Nothing simpler than a counter here.', 'Counting successful matches.'),
    N(17, 'Returns how many children were satisfied.', 'Every child has had its chance at a cookie.', 'A plain return of the counter.', 'Nothing else needs computing at this point.', 'The end of a counting routine.'),
  ],
  complexity: { time: 'O(n·m + n log n)', space: 'O(m)', reason: 'Each of the n children scans all m cookies; the greed list is sorted once and the used flags take m slots.' },
  run({ greed, cookies }, t) {
    const g = greed.slice().sort((a, b) => a - b);
    const used = cookies.map(() => false);
    const pic = (marks: Record<string, number> = {}, hi: number[] = []) => arrayViz(cookies, { marks, highlight: hi, settled: all(cookies.length).filter((k) => used[k]) });
    t.emit('sort', 2, `Children sorted by greed: ${listOf(g)}.`, arrayViz(g), [['g', [...g]]]);
    t.emit('flags', 3, 'Every cookie starts unused (the picture shows the cookies).', pic(), [['used', [...used]]]);
    let fed = 0;
    t.emit('init', 4, 'No child has been fed yet, so fed = 0.', pic(), [['fed', 0]]);
    for (const need of g) {
      t.emit('child', 5, `Next child needs a cookie of size ${S(need)} or more.`, pic(), [['need', need]]);
      let pick = -1;
      t.emit('none', 6, 'No cookie chosen for this child yet.', pic(), [['pick', -1]]);
      for (let k = 0; k < cookies.length; k++) {
        t.emit('scan', 7, `Look at cookie ${S(k)} of size ${S(cookies[k])}.`, pic({ k }, [k]), [['k', k]]);
        const ck = cookies[k] ?? 0;
        const better = !used[k] && ck >= need && (pick === -1 || ck < (cookies[pick] ?? 0));
        const why = used[k] ? 'already handed out' : ck < need ? `too small (${S(ck)} < ${S(need)})` : better ? 'fits and is the smallest fit so far' : 'fits, but an equal or smaller fit is already chosen';
        t.emit('test', 8, `Cookie ${S(k)} is ${why}.`, pic(pick >= 0 ? { k, pick } : { k }, [k]), [['k', k], ['pick', pick]]);
        if (better) {
          pick = k;
          t.emit('pick', 9, `Best fit so far: cookie ${S(k)} (size ${S(ck)}).`, pic({ pick }, [k]), [['pick', pick]]);
        }
      }
      t.emit('found', 12, pick !== -1 ? `Cookie ${S(pick)} fits this child.` : `No unused cookie reaches ${S(need)}; this child goes without.`, pic(pick >= 0 ? { pick } : {}), [['pick', pick]]);
      if (pick !== -1) {
        used[pick] = true;
        t.emit('use', 13, `Hand out cookie ${S(pick)}; it is now used.`, pic({ pick }, [pick]), [['used', [...used]]]);
        fed++;
        t.emit('count', 14, `Satisfied children so far: ${S(fed)}.`, pic(), [['fed', fed]]);
      }
    }
    t.emit('return', 17, `${S(fed)} child(ren) can be satisfied.`, pic(), [['answer', fed]]);
    return fed;
  },
};

export const assignCookies: AlgorithmDef<CookiesIn, number> = {
  id: 'assign-cookies',
  title: 'Assign cookies',
  source: credit(104, 'Assign Cookies', 253, 'assign-cookies'),
  family: 'greedy',
  catalogueIds: ['t0104'],
  fields: [
    { name: 'greed', label: 'Greed of each child', hint: 'Whole numbers 1 to 20, commas between. 1 to 8 children.' },
    { name: 'cookies', label: 'Cookie sizes', hint: 'Whole numbers 1 to 20, commas between. 0 to 8 cookies (may be empty).' },
  ],
  limits: '1–8 children and 0–8 cookies, each value from 1 to 20. (The original allows tens of thousands; eight keeps every comparison visible.)',
  parse(raw) {
    const greed = intList(raw['greed'], 'greed', { min: 1, max: 8, lo: 1, hi: 20 });
    if (!greed.ok) return greed;
    const cookies = intList(raw['cookies'], 'cookies', { min: 0, max: 8, lo: 1, hi: 20 });
    if (!cookies.ok) return cookies;
    return { ok: true, input: { greed: greed.input, cookies: cookies.input } };
  },
  optimalName: 'Sort both, walk the cookies with one pointer',
  approaches: [cookiesBrute],
  listing: `function solve({ greed, cookies }) {
  const g = greed.slice().sort((a, b) => a - b);
  const c = cookies.slice().sort((a, b) => a - b);
  let child = 0;
  for (let k = 0; k < c.length; k++) {
    if (child < g.length && c[k] >= g[child]) {
      child++;
    }
  }
  return child;
}`,
  syntaxLines: [8, 9, 11],
  notes: [
    fnNote('returns how many children can be given a cookie that satisfies them', 'greed and cookies'),
    N(2, 'Sorts a copy of the greed values from smallest to largest.', 'The least greedy child is always the easiest one to satisfy, so it is served first.', 'slice() copies, and the comparator a − b sorts numbers in ascending order.', 'Sorting in place would change the caller\'s list; the copy is cheap.', 'Greedy matching where the easiest demand goes first.'),
    N(3, 'Sorts a copy of the cookie sizes from smallest to largest.', 'Walking cookies smallest first hands each child the smallest cookie that is enough.', 'The same ascending comparator as for the greed list.', 'Scanning the unsorted cookies for every child is the slower brute approach.', 'Two sorted lists matched with two pointers.'),
    N(4, 'Points child at the least greedy child not yet fed.', 'Children are fed strictly in sorted order, so one index is enough to track them.', 'child is both the pointer and the count of fed children.', 'A separate counter would always equal child, so one variable does both jobs.', 'Two-pointer matching of sorted lists.'),
    N(5, 'Walks the cookies from smallest to largest.', 'Each cookie is offered once, to the easiest child still waiting.', 'k runs over every index of the sorted cookie list.', 'Stopping early when every child is fed would save a few steps; the check on the next line covers it.', 'Walking one sorted list against another.'),
    N(6, 'Checks a child is still waiting and this cookie is big enough for them.', 'A cookie too small for the least greedy child is too small for every child left, so it is safely skipped.', 'child < g.length guards the index; c[k] >= g[child] is the fit test.', 'Moving to the next child on a miss would be wrong: that child is greedier still.', 'Deciding whether a sorted item meets the smallest open demand.'),
    N(7, 'Feeds that child and moves to the next one.', 'The smallest cookie that fits went to the easiest child, keeping bigger cookies for greedier children.', 'child++ moves the pointer and grows the count at once.', 'Recording the pairing is possible but only the count is asked.', 'Advancing the second pointer after a match.'),
    N(10, 'Returns how many children were fed.', 'child counts exactly the children who received a cookie.', 'A plain return of the pointer, which doubles as the count.', 'Nothing else needs computing at this point.', 'The end of a two-pointer count.'),
  ],
  complexity: { time: 'O(n log n + m log m)', space: 'O(n + m)', reason: 'Two sorts, then one walk over the cookies; the copies take n + m slots (sorting in place would make it O(1) extra).' },
  run({ greed, cookies }, t) {
    const g = greed.slice().sort((a, b) => a - b);
    t.emit('sort-g', 2, `Children sorted by greed: ${listOf(g)}.`, arrayViz(g), [['g', [...g]]]);
    const c = cookies.slice().sort((a, b) => a - b);
    let child = 0;
    const given: number[] = [];
    const pic = (marks: Record<string, number> = {}, hi: number[] = []) => arrayViz(c, { marks, highlight: hi, settled: [...given] });
    t.emit('sort-c', 3, c.length > 0 ? `Cookies sorted by size: ${listOf(c)}.` : 'There are no cookies at all, so nobody can be fed.', pic(), [['c', [...c]]]);
    t.emit('init', 4, 'child = 0: the least greedy child is waiting first.', pic(), [['child', 0]]);
    for (let k = 0; k < c.length; k++) {
      const ck = c[k] ?? 0;
      t.emit('cookie', 5, `Offer the next smallest cookie, size ${S(ck)}.`, pic({ k }, [k]), [['k', k], ['child', child]]);
      const waiting = child < g.length;
      const fits = waiting && ck >= (g[child] ?? 0);
      t.emit(
        'test',
        6,
        !waiting ? 'Every child is already fed; this cookie is spare.' : fits ? `${S(ck)} ≥ ${S(g[child])}: it satisfies child ${S(child)}.` : `${S(ck)} < ${S(g[child])}: too small for this child, so too small for every child left.`,
        pic({ k }, [k]),
        [['k', k], ['child', child]],
      );
      if (fits) {
        child++;
        given.push(k);
        t.emit('feed', 7, `Cookie given; ${S(child)} child(ren) fed so far.`, pic({ k }), [['child', child]]);
      }
    }
    t.emit('return', 10, `${S(child)} child(ren) can be satisfied.`, pic(), [['answer', child]]);
    return child;
  },
  oracle: ({ greed, cookies }) => {
    // From the other end: the greediest child takes the largest cookie if it fits, else goes without.
    const g = [...greed].sort((a, b) => b - a);
    const c = [...cookies].sort((a, b) => b - a);
    let j = 0;
    let fed = 0;
    for (const need of g) {
      if (j < c.length && (c[j] ?? 0) >= need) {
        fed++;
        j++;
      }
    }
    return fed;
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Each child has a greed value and each cookie has a size. A child is content if given one cookie whose size is at least its greed; each cookie goes to at most one child. Return the largest number of content children.',
    inputFormat: 'A list of 1 to 8 greed values and a list of 0 to 8 cookie sizes, all whole numbers from 1 to 20.',
    outputFormat: 'One whole number: the most children that can be made content.',
    intuition: 'The least greedy child is the cheapest to please. If the smallest cookie cannot please even that child, it pleases nobody and can be thrown away. If it can, giving it to that child is never a mistake: any better plan could swap to this pairing without losing a child, and every bigger cookie stays free for greedier children.',
    bruteForce: 'Serve children from least greedy upward; for each, scan all cookies for the smallest unused one that fits. O(n·m) comparisons.',
    optimal: 'Sort both lists and walk the cookies once with a pointer at the least greedy unfed child: feed on a fit, skip the cookie otherwise. O(n log n + m log m).',
    edgeCases: ['No cookies at all: the answer is 0.', 'More cookies than children: the walk keeps going but no child is left to feed.', 'Every cookie is smaller than every greed value: the answer is 0.'],
    mistakes: ['Moving to the next child when a cookie is too small — the next child is greedier, so the cookie fits them even less.', 'Giving the biggest cookie to the least greedy child, which wastes it.', 'Forgetting that one cookie can only be given once.'],
    hints: ['Which child is easiest to please?', 'If the smallest cookie fails the easiest child, who else could it please?'],
    interview: 'Explain the exchange argument: in any best plan, the easiest child can be handed the smallest fitting cookie instead without losing anyone, so the greedy pairing is always safe.',
  },
  examples: [
    { name: 'Too few big cookies', raw: { greed: '2, 4, 5', cookies: '1, 2' }, why: 'Only the least greedy child can be satisfied; the 1 is too small for anyone.' },
    { name: 'Everyone fed', raw: { greed: '1, 3', cookies: '2, 3, 6' }, why: 'More cookies than children: every child is fed and a cookie is spare.' },
    { name: 'No cookies', raw: { greed: '4', cookies: '' }, why: 'An empty cookie list: the answer is 0.' },
    { name: 'Skips and repeats', raw: { greed: '5, 3, 3, 8', cookies: '2, 3, 9, 4' }, why: 'A too-small cookie is skipped, repeated greed values are fed one by one, and the greediest child goes without.' },
  ],
  generate(rand) {
    const hi = rand() < 0.5 ? 6 : 20;
    const n = randInt(rand, 1, 8);
    const m = rand() < 0.1 ? 0 : randInt(rand, 1, 8);
    return {
      greed: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', '),
      cookies: Array.from({ length: m }, () => randInt(rand, 1, hi)).join(', '),
    };
  },
};

// ───────────────────────────── 254 · Lemonade Change ─────────────────────────────

export interface BillsIn {
  readonly bills: number[];
}

const lemonadeBrute: Approach<BillsIn, boolean> = {
  key: 'brute',
  name: 'Try every way of giving change',
  idea: 'Serve customers in order, and whenever a 20 arrives try both ways of giving 15 back (10 + 5, or 5 + 5 + 5), backtracking if a choice later leaves someone without change. Correct, but each 20 can double the number of paths explored.',
  listing: `function solve({ bills }) {
  function serve(i, fives, tens) {
    if (i === bills.length) return true;
    const b = bills[i];
    if (b === 5) return serve(i + 1, fives + 1, tens);
    if (b === 10) {
      return fives > 0 && serve(i + 1, fives - 1, tens + 1);
    }
    if (tens > 0 && fives > 0 && serve(i + 1, fives - 1, tens - 1)) return true;
    return fives >= 3 && serve(i + 1, fives - 3, tens);
  }
  return serve(0, 0, 0);
}`,
  syntaxLines: [8, 11, 13],
  notes: [
    fnNote('says whether every customer can be given correct change', 'bills'),
    N(2, 'Defines serve: can customers i onward be served, holding this many 5s and 10s?', 'The till\'s contents are all that matter for the future, so they are the parameters.', 'i is the next customer; fives and tens count the notes in the till.', 'A loop cannot easily undo a choice; recursion backtracks for free.', 'Backtracking over choices with a small state.'),
    N(3, 'Succeeds once every customer has been served.', 'Reaching the end means every earlier choice worked out.', 'i === bills.length means there is no next customer.', 'Counting customers served is the same test written differently.', 'The success base case of a backtracking search.'),
    N(4, 'Reads the next customer\'s bill.', 'The bill decides which change, if any, is owed.', 'bills[i] is 5, 10 or 20.', 'Passing the bill as a parameter works but repeats the indexing.', 'Reading the current item in a recursive walk.'),
    N(5, 'A 5 needs no change: keep it and serve the next customer.', 'The lemonade costs 5, so the note goes straight into the till.', 'The recursive call adds one to fives.', 'There is no choice to make here, so there is nothing to try.', 'A step of the search with exactly one option.'),
    N(6, 'Checks whether the bill is a 10.', 'A 10 needs exactly one 5 back, the only way to make 5.', 'Strict equality against 10.', 'A switch statement works too; ifs keep each case short.', 'Branching on the kind of item.'),
    N(7, 'Gives one 5 back if there is one, then serves the rest.', 'Without a 5 there is no way to change a 10, so this path fails.', '&& stops early: with no 5 the result is false without recursing.', 'There is only one way to change a 10, so nothing else to try.', 'Failing a branch as soon as it is impossible.'),
    N(9, 'For a 20, first tries giving 10 + 5 and serving the rest.', 'If that path serves everyone, the answer is yes and the search can stop.', 'The call only runs when a 10 and a 5 are both in the till.', 'Trying 5 + 5 + 5 first would explore the same tree in another order.', 'Trying the first of several options in backtracking.'),
    N(10, 'Otherwise tries giving three 5s and serving the rest.', 'It is the only other way to make 15 from 5s and 10s.', '&& skips the call when there are fewer than three 5s.', 'The greedy rule knows 10 + 5 is never worse, which removes this branch entirely.', 'Trying the last option after the first one failed.'),
    N(12, 'Starts with the first customer and an empty till.', 'The stall opens with no change at all.', 'serve(0, 0, 0) answers the whole question.', 'Nothing simpler to start the search.', 'Launching a recursive search from its starting state.'),
  ],
  complexity: { time: 'O(2^k · n)', space: 'O(n)', reason: 'Each of the k twenty-notes may split the search in two, and a path is n customers long; the recursion is n calls deep.' },
  run({ bills }, t) {
    const n = bills.length;
    const pic = (i: number) => arrayViz(bills, { marks: i < n ? { i } : {}, highlight: i < n ? [i] : [], settled: all(Math.min(i, n)) });
    const serve = (i: number, fives: number, tens: number): boolean => {
      const v = [['i', i], ['fives', fives], ['tens', tens]] as const;
      t.emit('call', 2, i < n ? `Serve customer ${S(i)} holding ${S(fives)} five(s) and ${S(tens)} ten(s).` : `All ${S(n)} customers handled; till has ${S(fives)} five(s), ${S(tens)} ten(s).`, pic(i), v);
      if (i === n) {
        t.emit('done', 3, 'Every customer got correct change on this path.', pic(i), v);
        return true;
      }
      const b = bills[i] ?? 5;
      t.emit('bill', 4, `Customer ${S(i)} pays with a ${S(b)}.`, pic(i), [['b', b], ...v]);
      if (b === 5) {
        t.emit('five', 5, 'A 5 needs no change; it goes into the till.', pic(i), v);
        return serve(i + 1, fives + 1, tens);
      }
      t.emit('ten?', 6, b === 10 ? 'It is a 10: one 5 is owed back.' : 'It is a 20: 15 is owed back.', pic(i), v);
      if (b === 10) {
        t.emit('ten', 7, fives > 0 ? 'Give back a 5 and keep the 10.' : 'No 5 in the till: this path fails.', pic(i), v);
        return fives > 0 && serve(i + 1, fives - 1, tens + 1);
      }
      const can1 = tens > 0 && fives > 0;
      t.emit('try1', 9, can1 ? 'Try giving back 10 + 5.' : 'Cannot give 10 + 5 (missing a 10 or a 5).', pic(i), v);
      if (can1 && serve(i + 1, fives - 1, tens - 1)) return true;
      t.emit('try2', 10, fives >= 3 ? `Back at customer ${S(i)}: try giving three 5s.` : `Back at customer ${S(i)}: fewer than three 5s, so this path fails.`, pic(i), v);
      return fives >= 3 && serve(i + 1, fives - 3, tens);
    };
    const ok = serve(0, 0, 0);
    t.emit('return', 12, ok ? 'Some way of giving change serves everyone: true.' : 'No way of giving change serves everyone: false.', pic(n), [['answer', ok]]);
    return ok;
  },
};

export const lemonadeChange: AlgorithmDef<BillsIn, boolean> = {
  id: 'lemonade-change',
  title: 'Lemonade change',
  source: credit(328, 'Lemonade Change', 254, 'lemonade-change'),
  family: 'greedy',
  catalogueIds: ['t0328'],
  fields: [{ name: 'bills', label: 'Bills, in queue order', hint: 'Each 5, 10 or 20, commas between. Up to 10 customers.' }],
  limits: '1–10 customers, each paying 5, 10 or 20. (The original allows 100,000; ten keeps the brute search small.)',
  parse(raw) {
    const bills = intList(raw['bills'], 'bills', { min: 1, max: 10, lo: 5, hi: 20 });
    if (!bills.ok) return bills;
    const bad = bills.input.find((b) => b !== 5 && b !== 10 && b !== 20);
    if (bad !== undefined) return err('bills', `${S(bad)} is not a 5, 10 or 20 bill.`);
    return { ok: true, input: { bills: bills.input } };
  },
  optimalName: 'Count notes, prefer 10 + 5 for a 20',
  approaches: [lemonadeBrute],
  listing: `function solve({ bills }) {
  let fives = 0, tens = 0;
  for (const b of bills) {
    if (b === 5) {
      fives++;
    } else if (b === 10) {
      if (fives === 0) return false;
      fives--;
      tens++;
    } else if (tens > 0 && fives > 0) {
      tens--;
      fives--;
    } else if (fives >= 3) {
      fives -= 3;
    } else {
      return false;
    }
  }
  return true;
}`,
  syntaxLines: [15, 17, 18, 20],
  notes: [
    fnNote('says whether every customer can be given correct change', 'bills'),
    N(2, 'Starts with no 5s and no 10s in the till.', 'Only 5s and 10s are ever given as change, so only they are counted.', 'Two counters declared on one line.', '20s are never given back, so counting them would be wasted work.', 'Tracking a small inventory with counters.'),
    N(3, 'Serves the customers in queue order.', 'Change must come from notes already received, so order matters.', 'for...of gives each bill in turn.', 'An index loop works the same; the index is not needed.', 'Simulating a queue one item at a time.'),
    N(4, 'Checks whether the customer paid with a 5.', 'A 5 is the exact price, so no change is owed.', 'Strict equality against 5.', 'A switch works too; the chain of ifs reads top to bottom.', 'Branching on the kind of item.'),
    N(5, 'Keeps the 5 in the till.', 'It will be needed later as change for 10s and 20s.', 'fives++ adds one to the count.', 'Nothing simpler than a counter.', 'Growing an inventory.'),
    N(6, 'Otherwise checks whether the bill is a 10.', 'A 10 needs exactly one 5 back.', 'else if only runs when the bill was not a 5.', 'There is only one way to make 5, so there is no choice to weigh.', 'The second case of a chain of branches.'),
    N(7, 'Fails at once if there is no 5 to give back.', 'This customer cannot be served, so the answer is already false.', 'An early return ends the whole function.', 'Setting a flag and breaking also works but needs more lines.', 'Stopping a simulation at the first impossible step.'),
    N(8, 'Hands a 5 back as change.', 'The 10 paid 5 more than the price.', 'fives-- removes one 5 from the count.', 'Nothing simpler than a counter.', 'Spending from an inventory.'),
    N(9, 'Keeps the 10 in the till.', 'A 10 can later be part of the change for a 20.', 'tens++ adds one to the count.', 'Nothing simpler than a counter.', 'Growing an inventory.'),
    N(10, 'For a 20, checks whether a 10 and a 5 are both in the till.', 'Greedy choice: spend the 10 first, because a 10 only helps with 20s while a 5 helps with both 10s and 20s.', 'Both counters must be above zero.', 'Trying three 5s first can strand a later 10, which is the case the brute search had to backtrack from.', 'Spending the less flexible resource first.'),
    N(11, 'Gives back the 10.', 'It is half of the 15 owed.', 'tens-- removes one 10.', 'Nothing simpler than a counter.', 'Spending from an inventory.'),
    N(12, 'Gives back a 5 with it.', '10 + 5 makes the 15 owed.', 'fives-- removes one 5.', 'Nothing simpler than a counter.', 'Spending from an inventory.'),
    N(13, 'Otherwise checks for three 5s.', 'With no 10 to spend, three 5s are the only other way to make 15.', 'fives >= 3 makes sure the till holds enough.', 'Nothing else can make 15 from 5s and 10s.', 'Falling back to the second-best option.'),
    N(14, 'Gives back three 5s.', 'They make the 15 owed.', 'fives -= 3 removes three at once.', 'Three separate decrements would do the same.', 'Spending several units at once.'),
    N(16, 'Fails: this 20 cannot be changed.', 'Neither 10 + 5 nor 5 + 5 + 5 is in the till.', 'An early return ends the whole function.', 'There is no other way to make 15 from these notes.', 'Stopping a simulation at the first impossible step.'),
    N(19, 'Every customer was served: returns true.', 'The loop finished without any failed change.', 'A plain return after the loop.', 'Nothing else to check.', 'The success exit of a simulation.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the customers with constant work each; only two counters are kept.' },
  run({ bills }, t) {
    let fives = 0;
    let tens = 0;
    const n = bills.length;
    const pic = (i: number) => arrayViz(bills, { marks: i < n ? { i } : {}, highlight: i < n ? [i] : [], settled: all(Math.min(i, n)) });
    const v = (i: number) => [['i', i], ['fives', fives], ['tens', tens]] as const;
    t.emit('init', 2, 'The till starts empty: no 5s, no 10s.', pic(0), v(0));
    for (let i = 0; i < n; i++) {
      const b = bills[i] ?? 5;
      t.emit('next', 3, `Customer ${S(i)} pays with a ${S(b)}.`, pic(i), [['b', b], ...v(i)]);
      t.emit('is5', 4, b === 5 ? 'It is a 5: no change owed.' : `It is a ${S(b)}, not a 5: change is owed.`, pic(i), v(i));
      if (b === 5) {
        fives++;
        t.emit('keep5', 5, `Keep the 5; the till now has ${S(fives)} five(s).`, pic(i), v(i));
        continue;
      }
      t.emit('is10', 6, b === 10 ? 'It is a 10: one 5 is owed back.' : 'It is a 20, not a 10: 15 is owed back.', pic(i), v(i));
      if (b === 10) {
        t.emit('need5', 7, fives === 0 ? 'No 5 in the till: this customer cannot be changed, return false.' : `There is a 5 to give back (${S(fives)} in the till).`, pic(i), v(i));
        if (fives === 0) return false;
        fives--;
        t.emit('give5', 8, `Give a 5 back; ${S(fives)} five(s) left.`, pic(i), v(i));
        tens++;
        t.emit('keep10', 9, `Keep the 10; the till now has ${S(tens)} ten(s).`, pic(i), v(i));
        continue;
      }
      const both = tens > 0 && fives > 0;
      t.emit('has10and5', 10, both ? 'A 10 and a 5 are both in the till: spend the 10 first, keeping 5s for later.' : 'Not both a 10 and a 5 in the till.', pic(i), v(i));
      if (both) {
        tens--;
        t.emit('give10', 11, `Give back a 10; ${S(tens)} ten(s) left.`, pic(i), v(i));
        fives--;
        t.emit('give5b', 12, `And a 5; ${S(fives)} five(s) left.`, pic(i), v(i));
        continue;
      }
      t.emit('three5', 13, fives >= 3 ? `Three 5s are available (${S(fives)} in the till).` : `Only ${S(fives)} five(s): not enough for 15.`, pic(i), v(i));
      if (fives >= 3) {
        fives -= 3;
        t.emit('give15', 14, `Give back three 5s; ${S(fives)} five(s) left.`, pic(i), v(i));
        continue;
      }
      t.emit('fail', 16, 'This 20 cannot be changed: return false.', pic(i), v(i));
      return false;
    }
    t.emit('return', 19, 'Every customer got correct change: true.', pic(n), [['answer', true]]);
    return true;
  },
  oracle: ({ bills }) => {
    // Every reachable till state (fives, tens), trying both ways to change each 20.
    let states = new Set<string>(['0,0']);
    for (const b of bills) {
      const next = new Set<string>();
      for (const key of states) {
        const [f = 0, d = 0] = key.split(',').map(Number);
        if (b === 5) next.add(`${S(f + 1)},${S(d)}`);
        else if (b === 10) {
          if (f >= 1) next.add(`${S(f - 1)},${S(d + 1)}`);
        } else {
          if (f >= 1 && d >= 1) next.add(`${S(f - 1)},${S(d - 1)}`);
          if (f >= 3) next.add(`${S(f - 3)},${S(d)}`);
        }
      }
      states = next;
    }
    return states.size > 0;
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'Lemonade costs 5. Customers queue up and each pays with one 5, 10 or 20 note. The stall starts with no money and must hand back exact change using only notes it has received. Say whether every customer can be served.',
    inputFormat: 'A list of 1 to 10 bills in queue order, each 5, 10 or 20.',
    outputFormat: 'true if everyone can be given correct change, otherwise false.',
    intuition: 'Only 5s and 10s are ever handed back, so count them. A 10 has one way to be changed. A 20 has two (10 + 5 or 5 + 5 + 5), and the greedy choice is to spend the 10 when possible: a 5 can change both 10s and 20s, a 10 only 20s, so keeping 5s is never worse.',
    bruteForce: 'Backtrack: at every 20 try both ways of giving change and see if either lets everyone be served. Up to O(2^k · n) for k twenty-notes.',
    optimal: 'Walk the queue once with two counters, preferring 10 + 5 for each 20. O(n) time, O(1) space.',
    edgeCases: ['The first customer pays with a 10 or a 20: no change is possible, so false.', 'A single customer paying 5: trivially true.', 'A 20 when the till holds three 5s but no 10: the fallback is needed.'],
    mistakes: ['Giving three 5s for a 20 when a 10 is available, which can strand a later 10.', 'Counting 20s as change: they are never given back.', 'Treating the money as a total instead of separate notes — 15 in the till as one 10 and one 5 cannot change a second 10 after a 20.'],
    hints: ['Which notes can ever be given back as change?', 'For a 20, which note is more valuable to keep: a 5 or a 10?'],
    interview: 'State the exchange argument: any plan that pays a 20 with three 5s while holding a 10 can swap to 10 + 5 and still serve everyone, because the extra 5s it keeps can do everything the 10 could.',
  },
  examples: [
    { name: 'All served', raw: { bills: '5, 5, 10, 5, 20' }, why: 'Fives build up, a 10 is changed with a 5, then a 20 is changed with 10 + 5.' },
    { name: 'Ten first', raw: { bills: '10' }, why: 'The first customer pays with a 10 and the till is empty: false at once.' },
    { name: 'Three fives', raw: { bills: '5, 5, 5, 20, 5, 10' }, why: 'With no 10 in the till, the 20 is changed with three 5s.' },
    { name: 'Stuck on a 20', raw: { bills: '5, 10, 5, 10, 20' }, why: 'Each 10 uses up the only 5 in the till, so the 20 cannot be changed: false.' },
    { name: 'Choice matters', raw: { bills: '5, 5, 5, 10, 20, 10' }, why: 'The 20 has both options; paying 10 + 5 keeps a 5 for the last 10, while three 5s would have left none.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const p5 = rand() < 0.5 ? 0.6 : 0.45;
    const bills = Array.from({ length: n }, () => {
      const r = rand();
      return r < p5 ? 5 : r < p5 + (1 - p5) / 2 ? 10 : 20;
    });
    return { bills: bills.join(', ') };
  },
};

// ───────────────────────────── 255 · Fractional Knapsack ─────────────────────────────

export interface KnapIn {
  readonly values: number[];
  readonly weights: number[];
  readonly capacity: number;
}

/** A real number for an explanation: whole numbers plainly, others to three places. */
const real = (x: number) => (Number.isInteger(x) ? S(x) : x.toFixed(3));

const knapBrute: Approach<KnapIn, number> = {
  key: 'brute',
  name: 'Fill the bag in every possible order',
  idea: 'Any filling plan is "take items in some order, as much of each as still fits". So try all n! orders, fill the bag in each, and keep the best total. Correct, but n! orders explode quickly: 5 items already give 120.',
  listing: `function solve({ values, weights, capacity }) {
  const n = values.length;
  let best = 0;
  function tryOrder(order, left) {
    if (order.length === n) {
      let room = capacity, total = 0;
      for (const i of order) {
        const take = Math.min(weights[i], room);
        total += (values[i] * take) / weights[i];
        room -= take;
      }
      best = Math.max(best, total);
      return;
    }
    for (const i of left) {
      tryOrder([...order, i], left.filter((j) => j !== i));
    }
  }
  tryOrder([], values.map((_, i) => i));
  return best;
}`,
  syntaxLines: [11, 14, 17, 18, 21],
  notes: [
    fnNote('returns the largest value that fits in the bag when items may be cut', 'values, weights and capacity'),
    N(2, 'Stores how many items there are.', 'An order is complete once it lists all n items.', 'values.length; weights has the same length.', 'Reading values.length each time works but is noisier.', 'Naming a size used in a base case.'),
    N(3, 'Starts the best total at zero.', 'Every order gives a total of at least zero, so zero is a safe start.', 'A plain number that only grows.', '-Infinity would also work but zero reads more naturally for a value.', 'Keeping a running maximum.'),
    N(4, 'Defines tryOrder: extend a partial order with every item not yet used.', 'Building orders one item at a time reaches all n! of them.', 'order is the prefix so far; left holds the unused item numbers.', 'Heap\'s algorithm swaps in place, but is harder to read.', 'Generating permutations by recursion.'),
    N(5, 'Checks whether the order lists every item.', 'A complete order can be used to fill the bag.', 'order.length === n is the base case.', 'Checking left.length === 0 is the same test.', 'The base case of a permutation search.'),
    N(6, 'Starts filling an empty bag for this order.', 'Each order is filled from scratch.', 'room is the weight still free; total is the value packed.', 'Sharing one bag across orders would mix them up.', 'Simulating a plan from a clean state.'),
    N(7, 'Takes the items in this order.', 'The order decides which items get the room first.', 'for...of over the item numbers in order.', 'An index loop works the same; the index is not needed.', 'Following a fixed plan step by step.'),
    N(8, 'Takes the whole item, or only as much as still fits.', 'Items may be cut, so a partial item fills the last bit of room.', 'Math.min of the item\'s weight and the free room.', 'An if/else gives the same two cases in more lines.', 'Capping an amount by what is left.'),
    N(9, 'Adds the value of the part taken.', 'A cut item is worth its value in proportion to the weight taken.', 'value × take ÷ weight; a whole item adds its full value.', 'Precomputing value per unit weight gives the same result.', 'Prorating a value by a fraction.'),
    N(10, 'Uses up that much room.', 'The next item only gets what is left.', 'room -= take; once room is 0 later items add nothing.', 'Stopping when room hits 0 would save steps but not change the total.', 'Consuming a budget.'),
    N(12, 'Keeps the larger of the best so far and this order\'s total.', 'The answer is the best total over all orders.', 'Math.max returns the larger number.', 'An if statement does the same.', 'Keeping a running maximum.'),
    N(13, 'Ends this branch of the search.', 'A complete order has nothing left to extend.', 'A bare return goes back to the caller.', 'An else around the loop below does the same with more nesting.', 'Leaving a base case of a recursion.'),
    N(15, 'Tries each unused item as the next one in the order.', 'Every choice of next item leads to different orders.', 'for...of over the unused item numbers.', 'Nothing simpler covers every next choice.', 'Branching in a permutation search.'),
    N(16, 'Recurses with that item appended and removed from the unused list.', 'The rest of the order is built the same way.', 'Spread copies the prefix; filter drops the chosen item from left.', 'Mutating shared arrays and undoing them is faster but easier to get wrong.', 'Recursing on a smaller choice set.'),
    N(19, 'Starts the search with an empty order and every item unused.', 'The search must consider every item as the first one.', 'values.map((_, i) => i) lists the item numbers 0 to n − 1.', 'Nothing simpler to start the search.', 'Launching a recursive search.'),
    N(20, 'Returns the best total found.', 'Every order has been filled and compared.', 'A plain return of the running maximum.', 'Nothing else to compute.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(n! · n)', space: 'O(n²)', reason: 'n! orders, each filled in n steps; the recursion is n deep and each level copies a list of up to n items.' },
  run({ values, weights, capacity }, t) {
    const n = values.length;
    let best = 0;
    const pic = (order: number[], i?: number | undefined) => arrayViz(values, { highlight: [...order], marks: i === undefined ? {} : { i } });
    t.emit('n', 2, `There are ${S(n)} item(s) to arrange.`, pic([]), [['n', n]]);
    t.emit('best', 3, 'No order tried yet, so best = 0.', pic([]), [['best', 0]]);
    const tryOrder = (order: number[], left: number[]): void => {
      t.emit('call', 4, order.length === 0 ? 'Start with an empty order.' : `Order so far: item(s) ${order.join(', ')}.`, pic(order), [['order', [...order]], ['left', [...left]]]);
      if (order.length === n) {
        t.emit('full', 5, `The order ${order.join(', ')} lists every item.`, pic(order), [['order', [...order]]]);
        let room = capacity;
        let total = 0;
        t.emit('fresh', 6, `Fill an empty bag with room ${S(capacity)}.`, pic(order), [['room', room], ['total', 0]]);
        t.emit('walk', 7, `Take the items in the order ${order.join(', ')}.`, pic(order), [['order', [...order]]]);
        for (const i of order) {
          const w = weights[i] ?? 1;
          const take = Math.min(w, room);
          t.emit('take', 8, take === w ? `Item ${S(i)} (weight ${S(w)}) fits whole.` : take === 0 ? `No room left for item ${S(i)}.` : `Only ${S(take)} of item ${S(i)}'s weight ${S(w)} fits.`, pic(order, i), [['i', i], ['take', take]]);
          total += ((values[i] ?? 0) * take) / w;
          t.emit('add', 9, `Value packed so far: ${real(total)}.`, pic(order, i), [['total', total]]);
          room -= take;
          t.emit('room', 10, `Room left: ${S(room)}.`, pic(order, i), [['room', room]]);
        }
        const was = best;
        best = Math.max(best, total);
        t.emit('max', 12, total > was ? `${real(total)} beats ${real(was)}: new best.` : `${real(total)} does not beat the best, ${real(best)}.`, pic(order), [['best', best]]);
        t.emit('back', 13, 'This order is done; go back and try another.', pic(order), [['best', best]]);
        return;
      }
      t.emit('branch', 15, `Try each of item(s) ${left.join(', ')} next.`, pic(order), [['left', [...left]]]);
      for (const i of left) {
        t.emit('recurse', 16, `Put item ${S(i)} next after [${order.join(', ')}].`, pic([...order, i], i), [['i', i]]);
        tryOrder([...order, i], left.filter((j) => j !== i));
      }
    };
    t.emit('start', 19, 'Search every order, starting from an empty one.', pic([]), [['left', all(n)]]);
    tryOrder([], all(n));
    t.emit('return', 20, `The best total over all orders is ${real(best)}.`, pic([]), [['answer', best]]);
    return best;
  },
};

export const fractionalKnapsack: AlgorithmDef<KnapIn, number> = {
  id: 'fractional-knapsack',
  title: 'Fractional knapsack',
  source: credit(174, 'Fractional Knapsack', 255, 'fractional-knapsack'),
  family: 'greedy',
  catalogueIds: ['t0174'],
  fields: [
    { name: 'values', label: 'Item values', hint: 'Whole numbers 1 to 200, commas between. 1 to 5 items.' },
    { name: 'weights', label: 'Item weights', hint: 'Whole numbers 1 to 50, same order and count as the values.' },
    { name: 'capacity', label: 'Bag capacity', hint: 'One whole number from 1 to 200.' },
  ],
  limits: '1–5 items, values 1 to 200, weights 1 to 50, capacity 1 to 200. (The original allows 100,000 items; five keeps the every-order search to at most 120 orders.)',
  parse(raw) {
    const values = intList(raw['values'], 'values', { min: 1, max: 5, lo: 1, hi: 200 });
    if (!values.ok) return values;
    const weights = intList(raw['weights'], 'weights', { min: 1, max: 5, lo: 1, hi: 50 });
    if (!weights.ok) return weights;
    if (weights.input.length !== values.input.length) return err('weights', `${S(weights.input.length)} weights for ${S(values.input.length)} values — they must pair up.`);
    const capacity = intValue(raw['capacity'], 'capacity', 1, 200);
    if (!capacity.ok) return capacity;
    return { ok: true, input: { values: values.input, weights: weights.input, capacity: capacity.input } };
  },
  optimalName: 'Best value per unit weight first',
  approaches: [knapBrute],
  listing: `function solve({ values, weights, capacity }) {
  const order = values.map((_, i) => i);
  order.sort((a, b) => values[b] * weights[a] - values[a] * weights[b]);
  let room = capacity, total = 0;
  for (const i of order) {
    if (room === 0) break;
    const take = Math.min(weights[i], room);
    total += (values[i] * take) / weights[i];
    room -= take;
  }
  return total;
}`,
  syntaxLines: [10, 12],
  notes: [
    fnNote('returns the largest value that fits in the bag when items may be cut', 'values, weights and capacity'),
    N(2, 'Lists the item numbers 0 to n − 1.', 'Sorting the numbers, not the values, keeps each value with its weight.', 'map over values, keeping only the index.', 'Sorting [value, weight] pairs works just as well.', 'Sorting indices by a key computed from parallel arrays.'),
    N(3, 'Sorts the items by value per unit weight, best first.', 'Greedy choice: every unit of room should hold the most valuable stuff available, and since items can be cut there is never leftover room to worry about.', 'Comparing v_b / w_b with v_a / w_a by cross-multiplying avoids division and rounding.', 'Comparing the ratios directly also works, with floating-point noise.', 'Ordering by a ratio without dividing.'),
    N(4, 'Starts with the whole capacity free and nothing packed.', 'The bag fills as the loop runs.', 'Two variables declared on one line.', 'Nothing simpler here.', 'Initialising a budget and a running total.'),
    N(5, 'Takes the items in that order.', 'Higher-ratio items get the room first.', 'for...of over the sorted item numbers.', 'An index loop works the same; the index is not needed.', 'Following a sorted plan.'),
    N(6, 'Stops once the bag is full.', 'No later item can add anything to a full bag.', 'break leaves the loop early.', 'Letting the loop run on is correct but wastes steps.', 'Early exit when a budget is spent.'),
    N(7, 'Takes the whole item, or only as much as still fits.', 'Only the last item packed is ever cut, to fill the final gap exactly.', 'Math.min of the item\'s weight and the free room.', 'An if/else gives the same two cases in more lines.', 'Capping an amount by what is left.'),
    N(8, 'Adds the value of the part taken.', 'A cut item is worth its value in proportion to the weight taken.', 'value × take ÷ weight; a whole item adds its full value.', 'Precomputing the ratio gives the same result.', 'Prorating a value by a fraction.'),
    N(9, 'Uses up that much room.', 'The next item only gets what is left.', 'room -= take shrinks the free room by the weight just packed.', 'Nothing simpler than subtracting.', 'Consuming a budget.'),
    N(11, 'Returns the total value packed.', 'The bag is full or every item is in it.', 'A plain return of the running total.', 'Rounding is left to the caller, which prints six decimal places.', 'The end of a greedy fill.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'Sorting the n items dominates; the fill is one pass. The index list takes n slots.' },
  run({ values, weights, capacity }, t) {
    const n = values.length;
    let order = all(n);
    const done: number[] = [];
    const pic = (i?: number | undefined) => arrayViz(values, { settled: [...done], marks: i === undefined ? {} : { i }, highlight: i === undefined ? [] : [i] });
    t.emit('index', 2, `Item numbers: ${order.join(', ')}.`, pic(), [['order', [...order]]]);
    order = [...order].sort((a, b) => (values[b] ?? 0) * (weights[a] ?? 1) - (values[a] ?? 0) * (weights[b] ?? 1));
    t.emit('sort', 3, `By value per unit weight, best first: ${order.map((i) => `#${S(i)} (${real((values[i] ?? 0) / (weights[i] ?? 1))})`).join(', ')}.`, pic(), [['order', [...order]]]);
    let room = capacity;
    let total = 0;
    t.emit('init', 4, `Room ${S(capacity)} is free and nothing is packed yet.`, pic(), [['room', room], ['total', 0]]);
    for (const i of order) {
      t.emit('item', 5, `Next best item: #${S(i)}, value ${S(values[i])}, weight ${S(weights[i])}.`, pic(i), [['i', i], ['room', room]]);
      t.emit('full?', 6, room === 0 ? 'The bag is full: stop.' : `Room left is ${S(room)}, so keep packing.`, pic(i), [['room', room]]);
      if (room === 0) break;
      const w = weights[i] ?? 1;
      const take = Math.min(w, room);
      t.emit('take', 7, take === w ? `All of item #${S(i)} (weight ${S(w)}) fits.` : `Only ${S(take)} of its weight ${S(w)} fits: cut it.`, pic(i), [['take', take]]);
      total += ((values[i] ?? 0) * take) / w;
      done.push(i);
      t.emit('add', 8, `Value packed so far: ${real(total)}.`, pic(i), [['total', total]]);
      room -= take;
      t.emit('room', 9, `Room left: ${S(room)}.`, pic(i), [['room', room]]);
    }
    t.emit('return', 11, `The most value that fits is ${total.toFixed(6)}.`, pic(), [['answer', total]]);
    return total;
  },
  oracle: ({ values, weights, capacity }) => {
    // One unit of weight at a time, always from the item with the best value per unit that has some left.
    const left = [...weights];
    let total = 0;
    for (let u = 0; u < capacity; u++) {
      let pick = -1;
      for (let k = 0; k < values.length; k++) {
        if ((left[k] ?? 0) > 0 && (pick < 0 || (values[k] ?? 0) / (weights[k] ?? 1) > (values[pick] ?? 0) / (weights[pick] ?? 1))) pick = k;
      }
      if (pick < 0) break;
      left[pick] = (left[pick] ?? 0) - 1;
      total += (values[pick] ?? 0) / (weights[pick] ?? 1);
    }
    return total;
  },
  format: (o) => o.toFixed(6),
  teaching: {
    statement: 'Each item has a value and a weight, and any fraction of an item may be taken for the same fraction of its value. Find the largest total value that fits in a bag of the given capacity. Print it with six decimal places.',
    inputFormat: 'A list of 1 to 5 values (1 to 200), a matching list of weights (1 to 50), and a capacity from 1 to 200.',
    outputFormat: 'One number with exactly six decimal places, such as 110.000000.',
    intuition: 'Think of each item as a heap of identical units, each worth value ÷ weight. The bag holds capacity units, so the best bag is simply the capacity most valuable units available. Taking items by ratio, best first, does exactly that; cutting means no room is ever wasted, which is why greed is safe here but not in the 0/1 knapsack.',
    bruteForce: 'Try every order of the items, fill the bag in that order, and keep the best total: O(n! · n).',
    optimal: 'Sort by value per unit weight, take whole items while they fit and cut the first one that does not: O(n log n).',
    edgeCases: ['Every item fits: the answer is the sum of all values.', 'Capacity smaller than the best item: only a slice of that one item is taken.', 'Several items with the same ratio: any order among them gives the same total.'],
    mistakes: ['Sorting by value alone or by weight alone instead of by value per unit weight.', 'Using this greedy rule for the 0/1 knapsack, where items cannot be cut and it can be wrong.', 'Integer division when taking part of an item, which drops the fraction.'],
    hints: ['What is one unit of weight of each item worth?', 'If items can be cut, can the bag ever end up with unused room while items remain?'],
    interview: 'Give the swap argument: if the bag holds some weight of a lower-ratio item while a higher-ratio item is not fully taken, swapping equal weights raises the value, so the best bag follows the ratio order.',
  },
  examples: [
    { name: 'Last item cut', raw: { values: '30, 50, 90', weights: '5, 10, 30', capacity: '25' }, why: 'Two items fit whole and a third of the last is taken: 110.000000.' },
    { name: 'Everything fits', raw: { values: '30, 50', weights: '5, 10', capacity: '25' }, why: 'Room is left over, so the answer is the sum of the values: 80.000000.' },
    { name: 'Bag fills early', raw: { values: '10, 40, 30', weights: '5, 4, 6', capacity: '7' }, why: 'The bag is full after a part of the second item, so the loop stops before the last one.' },
    { name: 'One item, a slice', raw: { values: '50', weights: '20', capacity: '7' }, why: 'A single item larger than the bag: only 7/20 of it is taken, 17.500000.' },
    { name: 'Equal ratios', raw: { values: '30, 20, 40', weights: '3, 2, 4', capacity: '5' }, why: 'Every item is worth 10 per unit, so the order does not matter: 50.000000.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const vh = rand() < 0.4 ? 20 : 100;
    const wh = rand() < 0.4 ? 10 : 50;
    const values = Array.from({ length: n }, () => randInt(rand, 1, vh));
    const weights = Array.from({ length: n }, () => randInt(rand, 1, wh));
    const sum = weights.reduce((a, b) => a + b, 0);
    const capacity = rand() < 0.25 ? Math.min(200, sum + randInt(rand, 0, 10)) : randInt(rand, 1, Math.max(1, Math.min(200, sum)));
    return { values: values.join(', '), weights: weights.join(', '), capacity: S(capacity) };
  },
};

// ───────────────────────────── 256 · Jump Game - I ─────────────────────────────

export interface JumpIn {
  readonly nums: number[];
}

const jumpBrute: Approach<JumpIn, boolean> = {
  key: 'brute',
  name: 'Try every jump from every square',
  idea: 'From the current index, try every jump length the value allows (longest first) and recurse; succeed if any path lands on the last index. Correct, but without remembering dead ends the same squares are explored again and again, which is exponential in the worst case.',
  listing: `function solve({ nums }) {
  function canReach(i) {
    if (i >= nums.length - 1) return true;
    for (let step = nums[i]; step >= 1; step--) {
      if (canReach(i + step)) return true;
    }
    return false;
  }
  return canReach(0);
}`,
  syntaxLines: [6, 8, 10],
  notes: [
    fnNote('says whether the last index can be reached from index 0', 'nums'),
    N(2, 'Defines canReach: can the last index be reached starting from index i?', 'The question from i is the same question as from 0, one jump later.', 'A recursive function of the current index only.', 'An explicit stack works too, but the recursion reads more plainly.', 'Searching all paths in a small graph.'),
    N(3, 'Succeeds when i is on or past the last index.', 'Standing on the last index means a path has been found.', 'nums.length − 1 is the last index; >= also accepts an overshoot.', 'Only jumps that stay in range could be tried, with the same answer.', 'The success base case of a path search.'),
    N(4, 'Tries every jump length from nums[i] down to 1.', 'Any of them might be the one that leads to the end.', 'step counts down so the longest jump is tried first.', 'Counting up is equally correct; longest first often finishes sooner.', 'Branching over every allowed move.'),
    N(5, 'Recurses from the square that jump lands on, and stops at the first success.', 'One working path is enough to answer yes.', 'An early return true ends every call up the chain.', 'Remembering failed squares (memoisation) would avoid repeat work.', 'Depth-first search with an early exit.'),
    N(7, 'Fails: no jump from here leads to the end.', 'Every choice from this square has been tried.', 'Reached after the loop; a 0 on the square skips the loop entirely.', 'Nothing more to try from this square.', 'The failure exit of a backtracking search.'),
    N(9, 'Starts the search at index 0.', 'The question is about starting at the first index.', 'canReach(0) answers the whole problem.', 'Nothing simpler to start the search.', 'Launching a recursive search.'),
  ],
  complexity: { time: 'O(k^n)', space: 'O(n)', reason: 'With up to k jump choices per square and no memory of dead ends, the number of paths can grow exponentially; the recursion is at most n deep.' },
  run({ nums }, t) {
    const n = nums.length;
    const pic = (i: number, hi: number[] = []) => arrayViz(nums, { marks: i < n ? { i } : {}, highlight: hi });
    const canReach = (i: number): boolean => {
      t.emit('call', 2, `Can the end be reached from index ${S(i)}?`, pic(i, i < n ? [i] : []), [['i', i]]);
      if (i >= n - 1) {
        t.emit('end', 3, `Index ${S(i)} is the last index: a path exists.`, pic(i, [n - 1]), [['i', i]]);
        return true;
      }
      const v = nums[i] ?? 0;
      t.emit('steps', 4, v === 0 ? `nums[${S(i)}] is 0: no jump is possible from here.` : `Try jumps of ${S(v)} down to 1 from index ${S(i)}.`, pic(i, [i]), [['i', i], ['nums[i]', v]]);
      for (let step = v; step >= 1; step--) {
        t.emit('try', 5, `Jump ${S(step)} from index ${S(i)} to index ${S(i + step)}.`, pic(i, [i, Math.min(i + step, n - 1)]), [['i', i], ['step', step]]);
        if (canReach(i + step)) return true;
      }
      t.emit('fail', 7, `Every jump from index ${S(i)} is a dead end.`, pic(i, [i]), [['i', i]]);
      return false;
    };
    t.emit('start', 9, 'Start the search at index 0.', pic(0), [['i', 0]]);
    const ok = canReach(0);
    return ok;
  },
};

export const jumpGame: AlgorithmDef<JumpIn, boolean> = {
  id: 'jump-game',
  title: 'Jump game',
  source: credit(24, 'Jump Game - I', 256, 'jump-game---i'),
  family: 'greedy',
  catalogueIds: ['t0024'],
  fields: [{ name: 'nums', label: 'Maximum jump at each index', hint: 'Whole numbers 0 to 5, commas between. 1 to 10 of them.' }],
  limits: '1–10 numbers, each from 0 to 5. (The original allows 10,000 numbers up to 100,000; small values keep the every-path search readable.)',
  parse(raw) {
    const nums = intList(raw['nums'], 'nums', { min: 1, max: 10, lo: 0, hi: 5 });
    return nums.ok ? { ok: true as const, input: { nums: nums.input } } : nums;
  },
  optimalName: 'Track the furthest reachable index',
  approaches: [jumpBrute],
  listing: `function solve({ nums }) {
  let reach = 0;
  for (let i = 0; i < nums.length; i++) {
    if (i > reach) return false;
    reach = Math.max(reach, i + nums[i]);
  }
  return true;
}`,
  syntaxLines: [6, 8],
  notes: [
    fnNote('says whether the last index can be reached from index 0', 'nums'),
    N(2, 'Records that only index 0 is reachable so far.', 'The game starts standing on index 0.', 'reach is the furthest index known to be reachable.', 'A list of reachable flags works too, but one number is enough.', 'Tracking a growing frontier with one number.'),
    N(3, 'Walks the indices from left to right.', 'Every index that can be reached may extend how far the jumps go.', 'i runs from 0 to the last index.', 'Stopping once reach covers the last index would also be correct and a little faster.', 'A single left-to-right sweep.'),
    N(4, 'Fails if index i lies beyond everything reachable.', 'The reachable squares always form a block from 0 to reach, so a gap here means i and everything after it are cut off.', 'An early return false ends the function.', 'Checking every square\'s reachability one by one is the slow way.', 'Detecting a gap in a sweep.'),
    N(5, 'Extends reach with the furthest jump from i.', 'Greedy choice: there is no need to pick which jump to take — knowing the furthest point is enough, because every square before it is reachable too.', 'Math.max keeps the larger of the old reach and i + nums[i].', 'Trying each jump separately is the exponential brute approach.', 'Maintaining a running maximum frontier.'),
    N(7, 'Returns true: every index, including the last, was reachable.', 'The loop finished without finding a gap.', 'A plain return after the loop.', 'Returning reach >= nums.length − 1 says the same thing.', 'The success exit of a sweep.'),
  ],
  complexity: { time: 'O(n)', space: 'O(1)', reason: 'One pass over the array with constant work per index; only the reach variable is kept.' },
  run({ nums }, t) {
    const n = nums.length;
    let reach = 0;
    const pic = (i?: number | undefined) => arrayViz(nums, { marks: i === undefined ? {} : { i }, range: [0, Math.min(reach, n - 1)], highlight: i === undefined ? [] : [i] });
    t.emit('init', 2, 'Only index 0 is reachable at the start: reach = 0.', pic(), [['reach', 0]]);
    for (let i = 0; i < n; i++) {
      t.emit('index', 3, `Look at index ${S(i)} (jump up to ${S(nums[i])}).`, pic(i), [['i', i], ['reach', reach]]);
      t.emit('gap?', 4, i > reach ? `Index ${S(i)} is beyond reach ${S(reach)}: it cannot be reached, return false.` : `Index ${S(i)} is within reach ${S(reach)}.`, pic(i), [['i', i], ['reach', reach]]);
      if (i > reach) return false;
      const was = reach;
      reach = Math.max(reach, i + (nums[i] ?? 0));
      t.emit('extend', 5, reach > was ? `From ${S(i)} a jump reaches ${S(reach)}: reach grows.` : `From ${S(i)} the furthest jump lands at ${S(i + (nums[i] ?? 0))}, not past ${S(was)}.`, pic(i), [['reach', reach]]);
    }
    t.emit('return', 7, 'No gap was found, so the last index is reachable: true.', pic(), [['answer', true]]);
    return true;
  },
  oracle: ({ nums }) => {
    // Backwards table: good[i] says whether the end can be reached from i.
    const n = nums.length;
    const good = new Array<boolean>(n).fill(false);
    good[n - 1] = true;
    for (let i = n - 2; i >= 0; i--) {
      for (let s = 1; s <= (nums[i] ?? 0) && i + s < n; s++) {
        if (good[i + s]) good[i] = true;
      }
    }
    return good[0] ?? false;
  },
  format: (o) => (o ? 'true' : 'false'),
  teaching: {
    statement: 'Each number says the longest jump allowed from that index (any shorter jump is allowed too). Starting on index 0, say whether the last index can be reached.',
    inputFormat: 'A list of 1 to 10 whole numbers, each from 0 to 5.',
    outputFormat: 'true if the last index can be reached, otherwise false.',
    intuition: 'If index j is reachable, so is every index before it (stop short on the jump that passed it). So the reachable squares are always one block from 0 to some furthest index, and that one number is all that needs tracking. No jump has to be chosen at all, which is why the greedy sweep cannot go wrong.',
    bruteForce: 'Recursively try every jump length from every square and succeed if any path reaches the end. Exponential without memoisation.',
    optimal: 'Sweep left to right keeping the furthest reachable index; fail the moment an index lies beyond it. O(n) time, O(1) space.',
    edgeCases: ['A single number: already standing on the last index, so true (even if it is 0).', 'A 0 at index 0 with more numbers after it: stuck at once, false.', 'A 0 in the middle that can be jumped over: still true.'],
    mistakes: ['Always taking the longest jump, which can land on a 0 that a shorter jump would have skipped.', 'Failing whenever a 0 is seen, even when an earlier square jumps past it.', 'Checking reach only after updating it, which lets an unreachable square extend the reach.'],
    hints: ['If you can reach index 5, can you reach index 3?', 'What single number describes every square you can stand on?'],
    interview: 'Explain that the reachable set is a prefix, so tracking its right end is enough; then mention that the reverse sweep (moving a goal post leftwards) is an equally valid greedy.',
  },
  examples: [
    { name: 'Reachable', raw: { nums: '1, 3, 0, 2, 1' }, why: 'Several paths reach the end; the sweep never finds a gap.' },
    { name: 'Blocked by a zero', raw: { nums: '2, 1, 0, 3' }, why: 'Every path lands on the 0 at index 2, so the last index is cut off: false.' },
    { name: 'Single square', raw: { nums: '0' }, why: 'Index 0 is already the last index, so the answer is true even with a 0.' },
    { name: 'Two zeros in a row', raw: { nums: '2, 0, 0, 1' }, why: 'The longest jump lands on a 0, so the search must back off and try other jumps; the result is false.' },
    { name: 'Zero skipped', raw: { nums: '1, 2, 0, 1' }, why: 'A 0 in the middle is jumped over from index 1, so the end is reached: true.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 10);
    const hi = rand() < 0.5 ? 2 : 5;
    const nums = Array.from({ length: n }, () => (rand() < 0.2 ? 0 : randInt(rand, 0, hi)));
    return { nums: nums.join(', ') };
  },
};

// ───────────────────────────── 257 · Shortest Job First ─────────────────────────────

export interface BurstIn {
  readonly bt: number[];
}

const sjfBrute: Approach<BurstIn, number> = {
  key: 'brute',
  name: 'Try every running order',
  idea: 'Generate all n! orders of the jobs, add up the waiting time each order causes, and keep the smallest total. Correct, but n! grows so fast that even 10 jobs mean over three million orders.',
  listing: `function solve({ bt }) {
  let best = Infinity;
  function tryOrder(order, left) {
    if (left.length === 0) {
      let clock = 0, waited = 0;
      for (const b of order) {
        waited += clock;
        clock += b;
      }
      best = Math.min(best, waited);
      return;
    }
    for (let k = 0; k < left.length; k++) {
      tryOrder([...order, left[k]], [...left.slice(0, k), ...left.slice(k + 1)]);
    }
  }
  tryOrder([], bt);
  return Math.floor(best / bt.length);
}`,
  syntaxLines: [9, 12, 15, 16, 19],
  notes: [
    fnNote('returns the floor of the smallest possible average waiting time', 'bt'),
    N(2, 'Starts the best total waiting time at Infinity.', 'Any real order will beat it, so the first order tried becomes the best.', 'Infinity compares larger than every number.', 'Starting from the first order\'s total needs a special case.', 'Keeping a running minimum.'),
    N(3, 'Defines tryOrder: extend a partial running order with each job not yet placed.', 'Building orders one job at a time reaches all n! of them.', 'order holds the burst times placed so far; left holds the rest.', 'Heap\'s algorithm swaps in place, but is harder to read.', 'Generating permutations by recursion.'),
    N(4, 'Checks whether every job has been placed.', 'A complete order can be scored.', 'left.length === 0 is the base case.', 'Comparing order.length with bt.length is the same test.', 'The base case of a permutation search.'),
    N(5, 'Starts the clock at 0 with no waiting counted.', 'Every job is ready at time 0 and each order is scored from scratch.', 'clock is when the next job starts; waited is the running sum.', 'Nothing simpler for a fresh simulation.', 'Simulating a schedule from a clean state.'),
    N(6, 'Runs the jobs in this order.', 'The order decides how long each job waits.', 'for...of over the burst times in order.', 'An index loop works the same; the index is not needed.', 'Following a fixed plan step by step.'),
    N(7, 'Adds this job\'s waiting time: the current clock.', 'A job waits for every job that ran before it.', 'clock already holds the sum of the earlier bursts.', 'Summing the earlier bursts again for each job is slower.', 'Accumulating prefix sums.'),
    N(8, 'Moves the clock past this job.', 'The next job cannot start until this one finishes.', 'clock += b adds the burst time.', 'Nothing simpler than adding.', 'Advancing a simulated clock.'),
    N(10, 'Keeps the smaller of the best so far and this order\'s total.', 'The answer comes from the order with the least waiting.', 'Math.min returns the smaller number.', 'An if statement does the same.', 'Keeping a running minimum.'),
    N(11, 'Ends this branch of the search.', 'A complete order has nothing left to extend.', 'A bare return goes back to the caller.', 'An else around the loop below does the same with more nesting.', 'Leaving a base case of a recursion.'),
    N(13, 'Tries each remaining job as the next one to run.', 'Every choice of next job leads to different orders.', 'k runs over the indices of left.', 'Nothing simpler covers every next choice.', 'Branching in a permutation search.'),
    N(14, 'Recurses with job k appended and removed from the remaining list.', 'The rest of the order is built the same way.', 'Spread copies the prefix; two slices skip index k of left.', 'Swapping in place and undoing is faster but easier to get wrong.', 'Recursing on a smaller choice set.'),
    N(17, 'Starts the search with nothing placed and every job remaining.', 'Every job must be considered as the first to run.', 'tryOrder([], bt) explores the whole tree.', 'Nothing simpler to start the search.', 'Launching a recursive search.'),
    N(18, 'Returns the smallest total divided by n, rounded down.', 'The task asks for the average waiting time as a whole number, rounded down.', 'Math.floor drops the fraction of the average.', 'Math.trunc gives the same result for these non-negative numbers.', 'Turning a total into a floored average.'),
  ],
  complexity: { time: 'O(n! · n)', space: 'O(n²)', reason: 'n! orders, each scored in n steps; the recursion is n deep and each level copies lists of up to n jobs.' },
  run({ bt }, t) {
    let best = Infinity;
    const shown = () => (best === Infinity ? 'none yet' : S(best));
    t.emit('best', 2, 'No order scored yet, so best = Infinity.', arrayViz(bt), [['best', Infinity]]);
    const tryOrder = (order: number[], left: number[]): void => {
      const pic = (k?: number | undefined) => arrayViz([...order, ...left], { settled: all(order.length), marks: k === undefined ? {} : { k: order.length + k }, range: left.length > 0 ? [order.length, order.length + left.length - 1] : null });
      t.emit('call', 3, order.length === 0 ? 'Start building an order from scratch.' : `Placed so far: ${order.join(', ')}; still to place: ${listOf(left)}.`, pic(), [['order', [...order]], ['left', [...left]]]);
      if (left.length === 0) {
        t.emit('full', 4, `Complete order ${order.join(', ')}: score it.`, pic(), [['order', [...order]]]);
        let clock = 0;
        let waited = 0;
        t.emit('fresh', 5, 'Clock at 0, no waiting counted yet.', arrayViz(order, { settled: all(order.length) }), [['clock', 0], ['waited', 0]]);
        t.emit('walk', 6, `Run the jobs in the order ${order.join(', ')}.`, arrayViz(order), [['order', [...order]]]);
        order.forEach((b, j) => {
          waited += clock;
          t.emit('wait', 7, `The job of length ${S(b)} waits ${S(clock)}; total waiting ${S(waited)}.`, arrayViz(order, { marks: { j }, highlight: [j], settled: all(j) }), [['waited', waited]]);
          clock += b;
          t.emit('clock', 8, `It finishes at time ${S(clock)}.`, arrayViz(order, { marks: { j }, settled: all(j + 1) }), [['clock', clock]]);
        });
        const was = best;
        best = Math.min(best, waited);
        t.emit('min', 10, waited < was ? `Total ${S(waited)} is the best so far.` : `Total ${S(waited)} does not beat ${S(was)}.`, arrayViz(order), [['best', best]]);
        t.emit('back', 11, 'This order is scored; go back and try another.', arrayViz(order), [['best', best]]);
        return;
      }
      t.emit('branch', 13, `Try each of ${listOf(left)} as the next job.`, pic(), [['left', [...left]]]);
      for (let k = 0; k < left.length; k++) {
        t.emit('recurse', 14, `Run the job of length ${S(left[k])} next (best so far: ${shown()}).`, pic(k), [['k', k]]);
        tryOrder([...order, left[k] ?? 0], [...left.slice(0, k), ...left.slice(k + 1)]);
      }
    };
    t.emit('start', 17, 'Search every order of the jobs.', arrayViz(bt), [['left', [...bt]]]);
    tryOrder([], bt.slice());
    const ans = Math.floor(best / bt.length);
    t.emit('return', 18, `Least total waiting is ${S(best)}; ${S(best)} ÷ ${S(bt.length)} rounded down is ${S(ans)}.`, arrayViz(bt), [['answer', ans]]);
    return ans;
  },
};

export const shortestJobFirst: AlgorithmDef<BurstIn, number> = {
  id: 'shortest-job-first',
  title: 'Shortest job first',
  source: credit(959, 'Shortest Job First', 257, 'shortest-job-first'),
  family: 'greedy',
  catalogueIds: ['t0959'],
  fields: [{ name: 'bt', label: 'Burst time of each job', hint: 'Whole numbers 1 to 20, commas between. 1 to 5 jobs.' }],
  limits: '1–5 jobs, each burst time from 1 to 20. (The original allows 100,000 jobs; five keeps the every-order search to at most 120 orders.)',
  parse(raw) {
    const bt = intList(raw['bt'], 'bt', { min: 1, max: 5, lo: 1, hi: 20 });
    return bt.ok ? { ok: true as const, input: { bt: bt.input } } : bt;
  },
  optimalName: 'Run the shortest job first',
  approaches: [sjfBrute],
  listing: `function solve({ bt }) {
  const order = bt.slice().sort((a, b) => a - b);
  let clock = 0, waited = 0;
  for (const b of order) {
    waited += clock;
    clock += b;
  }
  return Math.floor(waited / bt.length);
}`,
  syntaxLines: [7, 9],
  notes: [
    fnNote('returns the floor of the smallest possible average waiting time', 'bt'),
    N(2, 'Sorts a copy of the burst times, shortest first.', 'Greedy choice: a job\'s burst is added to the wait of every job after it, so the shortest jobs should go first where they delay the most others.', 'slice() copies; the comparator a − b sorts ascending.', 'Trying every order (the brute approach) finds the same total in n! work.', 'Scheduling to minimise total completion or waiting time.'),
    N(3, 'Starts the clock at 0 with no waiting counted.', 'Every job is ready at time 0.', 'clock is when the next job starts; waited is the running sum.', 'Nothing simpler for a fresh simulation.', 'Simulating a schedule from a clean state.'),
    N(4, 'Runs the jobs shortest first.', 'This is the order that minimises the total waiting.', 'for...of over the sorted burst times.', 'An index loop works the same; the index is not needed.', 'Following a sorted plan.'),
    N(5, 'Adds this job\'s waiting time: the current clock.', 'A job waits for every job that ran before it.', 'clock already holds the sum of the earlier bursts.', 'Multiplying each burst by the number of jobs after it gives the same total.', 'Accumulating prefix sums.'),
    N(6, 'Moves the clock past this job.', 'The next job cannot start until this one finishes.', 'clock += b adds the burst time.', 'Nothing simpler than adding.', 'Advancing a simulated clock.'),
    N(8, 'Returns the total waiting divided by n, rounded down.', 'The task asks for the average waiting time as a whole number, rounded down.', 'Math.floor drops the fraction of the average.', 'Math.trunc gives the same result for these non-negative numbers.', 'Turning a total into a floored average.'),
  ],
  complexity: { time: 'O(n log n)', space: 'O(n)', reason: 'The sort dominates; the simulation is one pass. The sorted copy takes n slots.' },
  run({ bt }, t) {
    const order = bt.slice().sort((a, b) => a - b);
    t.emit('sort', 2, `Shortest first: ${order.join(', ')}.`, arrayViz(order), [['order', [...order]]]);
    let clock = 0;
    let waited = 0;
    t.emit('init', 3, 'Clock at 0, no waiting counted yet.', arrayViz(order), [['clock', 0], ['waited', 0]]);
    order.forEach((b, j) => {
      t.emit('job', 4, `Next job: length ${S(b)}, starting at time ${S(clock)}.`, arrayViz(order, { marks: { j }, highlight: [j], settled: all(j) }), [['b', b]]);
      waited += clock;
      t.emit('wait', 5, `It waited ${S(clock)}; total waiting is now ${S(waited)}.`, arrayViz(order, { marks: { j }, highlight: [j], settled: all(j) }), [['waited', waited]]);
      clock += b;
      t.emit('clock', 6, `It finishes at time ${S(clock)}.`, arrayViz(order, { marks: { j }, settled: all(j + 1) }), [['clock', clock]]);
    });
    const ans = Math.floor(waited / bt.length);
    t.emit('return', 8, `${S(waited)} ÷ ${S(bt.length)} rounded down is ${S(ans)}.`, arrayViz(order, { settled: all(order.length) }), [['answer', ans]]);
    return ans;
  },
  oracle: ({ bt }) => {
    // In ascending order, the k-th job (0-based) delays the n − 1 − k jobs after it by its burst.
    const a = [...bt].sort((x, y) => x - y);
    const n = a.length;
    const total = a.reduce((sum, b, k) => sum + b * (n - 1 - k), 0);
    return Math.floor(total / n);
  },
  format: (o) => S(o),
  teaching: {
    statement: 'Jobs are all ready at time 0 and run one at a time without interruption; each job\'s burst time is how long it runs. A job\'s waiting time is how long it sits before starting. Choose the running order with the least total waiting and return the average waiting time, rounded down to a whole number.',
    inputFormat: 'A list of 1 to 5 burst times, each from 1 to 20.',
    outputFormat: 'One whole number: the smallest average waiting time, rounded down.',
    intuition: 'A job\'s burst is added to the waiting time of every job that runs after it, so the first job\'s burst is counted n − 1 times and the last one\'s not at all. To make the total small, the biggest counts should multiply the smallest bursts: run the shortest job first.',
    bruteForce: 'Try all n! running orders, total the waiting for each, keep the least. O(n! · n).',
    optimal: 'Sort the bursts ascending and sum each job\'s start time. O(n log n).',
    edgeCases: ['A single job never waits: the answer is 0.', 'Equal burst times: every order gives the same total.', 'A total that does not divide evenly by n: the average is rounded down.'],
    mistakes: ['Adding the job\'s own burst to its waiting time (that is its completion time).', 'Rounding the average to the nearest whole number instead of down.', 'Running the jobs in the given order instead of sorting.'],
    hints: ['How many other jobs does the first job delay?', 'Swap two neighbouring jobs where the longer runs first: what happens to the total?'],
    interview: 'Give the exchange argument: if a longer job runs just before a shorter one, swapping them makes the second of the pair wait less and leaves everyone else unchanged, so a sorted order is optimal.',
  },
  examples: [
    { name: 'Mixed bursts', raw: { bt: '6, 2, 5, 1, 3' }, why: 'Shortest first gives waits 0, 1, 3, 6, 11: total 21, average 4.2 rounds down to 4.' },
    { name: 'Already sorted', raw: { bt: '2, 3, 4, 5' }, why: 'Waits 0, 2, 5, 9 give 16 over 4 jobs: exactly 4.' },
    { name: 'Single job', raw: { bt: '5' }, why: 'One job never waits: the answer is 0.' },
    { name: 'Rounded down', raw: { bt: '7, 2, 4' }, why: 'Waits 0, 2, 6 give 8 over 3 jobs: 2.67 rounds down to 2.' },
    { name: 'All equal', raw: { bt: '3, 3, 3' }, why: 'Every order is equally good: waits 0, 3, 6, average 3.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 5);
    const hi = rand() < 0.4 ? 4 : 20;
    return { bt: Array.from({ length: n }, () => randInt(rand, 1, hi)).join(', ') };
  },
};

// ───────────────────────────── 258 · Job Sequencing ─────────────────────────────

export interface JobsIn {
  readonly deadline: number[];
  readonly profit: number[];
}
type JobsOut = [number, number];

const jobsBrute: Approach<JobsIn, JobsOut> = {
  key: 'brute',
  name: 'Try every set of jobs',
  idea: 'Look at all 2^n sets of jobs. A set can be scheduled exactly when, sorted by deadline, its k-th job has a deadline of at least k. Keep the feasible set with the most profit. Correct, but 2^n sets is far too many for large n.',
  listing: `function solve({ deadline, profit }) {
  const n = profit.length;
  let bestCount = 0, bestProfit = 0;
  for (let mask = 1; mask < (1 << n); mask++) {
    const ds = [];
    let sum = 0;
    for (let j = 0; j < n; j++) {
      if (mask & (1 << j)) {
        ds.push(deadline[j]);
        sum += profit[j];
      }
    }
    ds.sort((a, b) => a - b);
    const fits = ds.every((d, k) => d >= k + 1);
    if (fits && sum > bestProfit) {
      bestProfit = sum;
      bestCount = ds.length;
    }
  }
  return [bestCount, bestProfit];
}`,
  syntaxLines: [11, 12, 18, 19, 21],
  notes: [
    fnNote('returns how many jobs are done and the most profit they earn', 'deadline and profit'),
    N(2, 'Stores how many jobs there are.', 'The sets of jobs are numbered from 1 to 2^n − 1.', 'profit.length; deadline has the same length.', 'Reading profit.length each time works but is noisier.', 'Naming a size used by a bitmask loop.'),
    N(3, 'Starts with no jobs done and no profit.', 'The empty set is always feasible and earns 0.', 'Two variables declared on one line.', 'Storing the best set itself is possible but only its size and profit are asked.', 'Keeping a running best.'),
    N(4, 'Numbers every non-empty set of jobs with a bitmask.', 'Bit j of mask says whether job j is in the set, so the loop visits every set once.', '1 << n is 2^n; mask runs from 1 to 2^n − 1.', 'Recursion over take/skip choices visits the same sets.', 'Enumerating all subsets of a small set.'),
    N(5, 'Starts an empty list of this set\'s deadlines.', 'Feasibility depends only on the deadlines in the set.', 'An array literal that grows below.', 'Nothing simpler to collect them.', 'Gathering the members of a subset.'),
    N(6, 'Starts this set\'s profit at zero.', 'The set\'s profit is the sum of its jobs\' profits.', 'A plain running sum.', 'Summing after collecting the jobs works too.', 'Totalling the members of a subset.'),
    N(7, 'Looks at every job number.', 'Each job may or may not be in this set.', 'j runs from 0 to n − 1.', 'Peeling set bits one by one is faster but harder to read.', 'Decoding a bitmask.'),
    N(8, 'Checks whether job j is in the set.', 'Only jobs in the set are scheduled.', 'mask & (1 << j) is non-zero when bit j is on.', 'Testing (mask >> j) & 1 is the same check.', 'Reading one bit of a mask.'),
    N(9, 'Records job j\'s deadline.', 'It is needed for the feasibility test.', 'push appends to ds.', 'Nothing simpler to collect it.', 'Gathering the members of a subset.'),
    N(10, 'Adds job j\'s profit.', 'The set earns the profit of every job in it.', 'sum += profit[j].', 'Nothing simpler than adding the profit.', 'Totalling the members of a subset.'),
    N(13, 'Sorts the set\'s deadlines, earliest first.', 'If the set can be scheduled at all, it can be in earliest-deadline order.', 'The comparator a − b sorts ascending.', 'Trying every order of the set would test the same thing much more slowly.', 'Checking a schedule in earliest-deadline order.'),
    N(14, 'Checks that the k-th job (counting from 1) has a deadline of at least k.', 'In deadline order the k-th job finishes at time k, so it must be due no earlier.', 'every stops at the first job that would be late.', 'Simulating slot by slot gives the same answer.', 'Testing that unit jobs meet their deadlines.'),
    N(15, 'Checks the set is feasible and beats the best profit.', 'Only schedulable sets count, and only a higher profit is an improvement.', 'Both conditions joined with &&.', 'Ties keep the first set found; every most-profitable set has the same size.', 'Updating a best answer under a constraint.'),
    N(16, 'Records the new best profit.', 'This set earns more than any feasible set before it.', 'A plain assignment.', 'Nothing simpler than storing it.', 'Keeping a running best.'),
    N(17, 'Records how many jobs that set does.', 'The answer reports the count with the profit.', 'ds.length is the size of the set.', 'Counting the bits of mask gives the same number.', 'Keeping a running best.'),
    N(20, 'Returns the count and the profit of the best set.', 'Every set has been checked.', 'An array of two numbers, count first.', 'Returning an object would need different output handling.', 'The end of an exhaustive search.'),
  ],
  complexity: { time: 'O(2^n · n log n)', space: 'O(n)', reason: '2^n sets, each collected in n steps and sorted; the deadline list holds at most n numbers.' },
  run({ deadline, profit }, t) {
    const n = profit.length;
    let bestCount = 0;
    let bestProfit = 0;
    const pic = (mask: number, j?: number | undefined) => arrayViz(profit, { highlight: all(n).filter((k) => (mask & (1 << k)) !== 0), marks: j === undefined ? {} : { j } });
    t.emit('n', 2, `There are ${S(n)} job(s), so ${S((1 << n) - 1)} non-empty set(s).`, pic(0), [['n', n]]);
    t.emit('best', 3, 'No set chosen yet: count 0, profit 0.', pic(0), [['bestCount', 0], ['bestProfit', 0]]);
    for (let mask = 1; mask < 1 << n; mask++) {
      const members = all(n).filter((k) => (mask & (1 << k)) !== 0);
      t.emit('set', 4, `Set ${S(mask)}: jobs ${members.join(', ')}.`, pic(mask), [['mask', mask]]);
      const ds: number[] = [];
      t.emit('ds', 5, 'Collect this set\'s deadlines.', pic(mask), [['ds', []]]);
      let sum = 0;
      t.emit('sum', 6, 'This set\'s profit starts at 0.', pic(mask), [['sum', 0]]);
      t.emit('loop', 7, 'Check each job for membership.', pic(mask), [['mask', mask]]);
      for (let j = 0; j < n; j++) {
        const inSet = (mask & (1 << j)) !== 0;
        t.emit('bit', 8, inSet ? `Job ${S(j)} is in the set.` : `Job ${S(j)} is not in the set.`, pic(mask, j), [['j', j]]);
        if (inSet) {
          ds.push(deadline[j] ?? 1);
          t.emit('push', 9, `Its deadline is ${S(deadline[j])}.`, pic(mask, j), [['ds', [...ds]]]);
          sum += profit[j] ?? 0;
          t.emit('add', 10, `Profit so far: ${S(sum)}.`, pic(mask, j), [['sum', sum]]);
        }
      }
      ds.sort((a, b) => a - b);
      t.emit('sort', 13, `Deadlines, earliest first: ${ds.join(', ')}.`, pic(mask), [['ds', [...ds]]]);
      const late = ds.findIndex((d, k) => d < k + 1);
      const fits = late === -1;
      t.emit('fits', 14, fits ? 'Each job finishes by its deadline: the set can be scheduled.' : `The job in slot ${S(late + 1)} has deadline ${S(ds[late])}: it would be late.`, pic(mask), [['fits', fits]]);
      const better = fits && sum > bestProfit;
      t.emit('cmp', 15, !fits ? 'Not schedulable, so it cannot be the answer.' : better ? `Profit ${S(sum)} beats ${S(bestProfit)}.` : `Profit ${S(sum)} does not beat ${S(bestProfit)}.`, pic(mask), [['sum', sum], ['bestProfit', bestProfit]]);
      if (better) {
        bestProfit = sum;
        t.emit('bp', 16, `Best profit is now ${S(bestProfit)}.`, pic(mask), [['bestProfit', bestProfit]]);
        bestCount = ds.length;
        t.emit('bc', 17, `Done with ${S(bestCount)} job(s).`, pic(mask), [['bestCount', bestCount]]);
      }
    }
    const out: JobsOut = [bestCount, bestProfit];
    t.emit('return', 20, `Best: ${S(bestCount)} job(s) for a profit of ${S(bestProfit)}.`, pic(0), [['answer', [...out]]]);
    return out;
  },
};

export const jobSequencing: AlgorithmDef<JobsIn, JobsOut> = {
  id: 'job-sequencing',
  title: 'Job sequencing',
  source: credit(160, 'Job sequencing Problem', 258, 'job-sequencing-problem'),
  family: 'greedy',
  catalogueIds: ['t0160'],
  fields: [
    { name: 'deadline', label: 'Deadline of each job', hint: 'Whole numbers 1 to 6, commas between. 1 to 6 jobs.' },
    { name: 'profit', label: 'Profit of each job', hint: 'Whole numbers 1 to 500, same order and count as the deadlines.' },
  ],
  limits: '1–6 jobs, deadlines 1 to 6, profits 1 to 500. (The original allows 10,000 jobs; six keeps the every-set search to 63 sets.)',
  parse(raw) {
    const deadline = intList(raw['deadline'], 'deadline', { min: 1, max: 6, lo: 1, hi: 6 });
    if (!deadline.ok) return deadline;
    const profit = intList(raw['profit'], 'profit', { min: 1, max: 6, lo: 1, hi: 500 });
    if (!profit.ok) return profit;
    if (profit.input.length !== deadline.input.length) return err('profit', `${S(profit.input.length)} profits for ${S(deadline.input.length)} deadlines — they must pair up.`);
    return { ok: true, input: { deadline: deadline.input, profit: profit.input } };
  },
  optimalName: 'Most profitable first, in the latest free slot',
  approaches: [jobsBrute],
  listing: `function solve({ deadline, profit }) {
  const order = profit.map((_, i) => i);
  order.sort((a, b) => profit[b] - profit[a]);
  const slot = new Array(Math.max(...deadline) + 1).fill(-1);
  let count = 0, total = 0;
  for (const j of order) {
    for (let t = deadline[j]; t >= 1; t--) {
      if (slot[t] === -1) {
        slot[t] = j;
        count++;
        total += profit[j];
        break;
      }
    }
  }
  return [count, total];
}`,
  syntaxLines: [13, 14, 15, 17],
  notes: [
    fnNote('returns how many jobs are done and the most profit they earn', 'deadline and profit'),
    N(2, 'Lists the job numbers 0 to n − 1.', 'Sorting the numbers keeps each profit with its deadline.', 'map over profit, keeping only the index.', 'Sorting [deadline, profit] pairs works just as well.', 'Sorting indices by a key from parallel arrays.'),
    N(3, 'Sorts the jobs by profit, highest first.', 'Greedy choice: a more profitable job should never be dropped to make room for a less profitable one, so the richest jobs claim slots first.', 'The comparator profit[b] − profit[a] sorts descending.', 'Considering jobs by deadline instead needs a heap to swap out cheap jobs.', 'Greedy selection by weight.'),
    N(4, 'Makes one empty time slot per unit of time, up to the latest deadline.', 'Each job takes one unit, so slot t is the job finishing at time t.', 'Index 0 is unused so slot numbers match times 1, 2, …; −1 means free.', 'A set of free slots or a disjoint-set structure finds free slots faster.', 'Scheduling unit-length jobs into time slots.'),
    N(5, 'Starts with no jobs done and no profit.', 'Both numbers grow as jobs are placed.', 'Two counters declared on one line.', 'Nothing simpler here.', 'Initialising running totals.'),
    N(6, 'Takes the jobs in order of profit.', 'Each job tries to claim a slot before any cheaper job.', 'for...of over the sorted job numbers.', 'An index loop works the same; the index is not needed.', 'Following a sorted plan.'),
    N(7, 'Searches for a free slot from the job\'s deadline back to time 1.', 'Using the latest possible slot keeps earlier slots free for jobs with tighter deadlines.', 't counts down from deadline[j] to 1.', 'Taking the earliest free slot can block a later job that is due soon.', 'Placing an item as late as its limit allows.'),
    N(8, 'Checks whether slot t is free.', 'Only one job can run in each unit of time.', '−1 marks a free slot.', 'A boolean array would work just as well.', 'Testing whether a resource is free.'),
    N(9, 'Puts job j in slot t.', 'It finishes by its deadline and earns its profit.', 'Stores the job number in the slot.', 'Storing true is enough for the count, but the number shows which job runs.', 'Claiming a resource.'),
    N(10, 'Counts one more job done.', 'The answer reports how many jobs run.', 'count++ adds one.', 'Counting filled slots at the end gives the same number.', 'Counting successful placements.'),
    N(11, 'Adds the job\'s profit.', 'The answer reports the total profit earned.', 'total += profit[j].', 'Nothing simpler than adding the profit.', 'Totalling chosen items.'),
    N(12, 'Stops searching once the job is placed.', 'A job runs only once, so no other slot is needed.', 'break leaves the inner loop only.', 'A flag checked in the loop condition does the same.', 'Ending a search at the first success.'),
    N(16, 'Returns the count and the total profit.', 'Every job has had its chance at a slot.', 'An array of two numbers, count first.', 'Returning an object would need different output handling.', 'The end of a greedy schedule.'),
  ],
  complexity: { time: 'O(n log n + n·D)', space: 'O(D)', reason: 'Sorting the n jobs, then each job may scan back over up to D slots, where D is the latest deadline; the slot array has D + 1 entries.' },
  run({ deadline, profit }, t) {
    const n = profit.length;
    let order = all(n);
    t.emit('index', 2, `Job numbers: ${order.join(', ')}.`, arrayViz(profit), [['order', [...order]]]);
    order = [...order].sort((a, b) => (profit[b] ?? 0) - (profit[a] ?? 0));
    t.emit('sort', 3, `By profit, highest first: ${order.map((j) => `#${S(j)} (${S(profit[j])})`).join(', ')}.`, arrayViz(order.map((j) => profit[j] ?? 0)), [['order', [...order]]]);
    const maxD = Math.max(...deadline);
    const slot = new Array<number>(maxD + 1).fill(-1);
    // The picture shows times 1..maxD; each cell holds the profit earned there, or 0 when free.
    const pic = (s?: number | undefined) => arrayViz(slot.slice(1).map((j) => (j === -1 ? 0 : (profit[j] ?? 0))), { settled: all(maxD).filter((k) => slot[k + 1] !== -1), marks: s === undefined ? {} : { t: s - 1 }, highlight: s === undefined ? [] : [s - 1] });
    t.emit('slots', 4, `${S(maxD)} empty time slot(s), times 1 to ${S(maxD)}.`, pic(), [['slot', [...slot]]]);
    let count = 0;
    let total = 0;
    t.emit('init', 5, 'No jobs done yet: count 0, profit 0.', pic(), [['count', 0], ['total', 0]]);
    for (const j of order) {
      t.emit('job', 6, `Job #${S(j)}: profit ${S(profit[j])}, due by time ${S(deadline[j])}.`, pic(), [['j', j]]);
      const d = deadline[j] ?? 1;
      let placed = false;
      for (let s = d; s >= 1; s--) {
        t.emit('try', 7, s === d ? `Try its latest allowed slot, time ${S(s)}.` : `Try the earlier slot, time ${S(s)}.`, pic(s), [['t', s]]);
        const free = slot[s] === -1;
        t.emit('free?', 8, free ? `Time ${S(s)} is free.` : `Time ${S(s)} is taken by job #${S(slot[s])}.`, pic(s), [['t', s]]);
        if (free) {
          slot[s] = j;
          t.emit('place', 9, `Job #${S(j)} runs at time ${S(s)}.`, pic(s), [['slot', [...slot]]]);
          count++;
          t.emit('count', 10, `Jobs done: ${S(count)}.`, pic(s), [['count', count]]);
          total += profit[j] ?? 0;
          t.emit('profit', 11, `Profit so far: ${S(total)}.`, pic(s), [['total', total]]);
          t.emit('stop', 12, 'Placed, so stop looking for a slot for this job.', pic(s), [['t', s]]);
          placed = true;
          break;
        }
      }
      if (!placed) t.emit('skip', 6, `No free slot by time ${S(d)}: job #${S(j)} is dropped; move to the next job.`, pic(), [['j', j]]);
    }
    const out: JobsOut = [count, total];
    t.emit('return', 16, `${S(count)} job(s) done for a profit of ${S(total)}.`, pic(), [['answer', [...out]]]);
    return out;
  },
  oracle: ({ deadline, profit }) => {
    // Earliest deadline first, keeping the most profitable jobs: when a job does not fit, it
    // replaces the cheapest kept job if it pays more.
    const jobs = deadline.map((d, i) => [d, profit[i] ?? 0] as const).sort((a, b) => a[0] - b[0]);
    const kept: number[] = [];
    for (const [d, p] of jobs) {
      if (kept.length < d) kept.push(p);
      else {
        let lo = 0;
        for (let k = 1; k < kept.length; k++) if ((kept[k] ?? 0) < (kept[lo] ?? 0)) lo = k;
        if ((kept[lo] ?? 0) < p) kept[lo] = p;
      }
    }
    return [kept.length, kept.reduce((a, b) => a + b, 0)];
  },
  format: (o) => `${S(o[0])} ${S(o[1])}`,
  teaching: {
    statement: 'Each job takes one unit of time and earns its profit only if it finishes by its deadline; one job runs at a time, starting at time 0. Choose jobs to earn the most profit, and report how many jobs are done and the total profit.',
    inputFormat: 'A list of 1 to 6 deadlines (1 to 6) and a matching list of profits (1 to 500). Job k is the k-th pair.',
    outputFormat: 'Two whole numbers: the number of jobs done, then the total profit.',
    intuition: 'Take jobs from most to least profitable. If the richest job can still fit, doing it is never a mistake: any best plan without it could swap it in for some cheaper job. Place it in the latest free slot before its deadline, so the earlier slots stay open for jobs that are due sooner.',
    bruteForce: 'Check all 2^n sets of jobs for feasibility (sorted by deadline, the k-th must be due at time k or later) and keep the most profitable: O(2^n · n log n).',
    optimal: 'Sort by profit descending and drop each job into the latest free slot at or before its deadline: O(n log n + n·D).',
    edgeCases: ['A single job: it always fits (its deadline is at least 1).', 'Many jobs sharing deadline 1: only the most profitable one runs.', 'Every job fits: the answer is all n jobs and the sum of the profits.'],
    mistakes: ['Putting a job in the earliest free slot, which can block a later job with a tight deadline.', 'Sorting by deadline alone and taking jobs in that order, which can keep cheap jobs over rich ones.', 'Forgetting that slot times start at 1, so a deadline of d allows slots 1 to d.'],
    hints: ['Which job would you least like to give up?', 'Where should that job go so it gets in the way of as few other jobs as possible?'],
    interview: 'Explain both greedy decisions: profit order (an exchange argument) and latest free slot (keeps earlier slots for tighter deadlines). Mention that a disjoint-set "next free slot" structure speeds the slot search up to nearly O(1).',
  },
  examples: [
    { name: 'Three due at time 1', raw: { deadline: '3, 1, 1, 1', profit: '15, 25, 50, 35' }, why: 'Only one of the three jobs due at time 1 can run, so the best one (50) does, plus the job due by 3: 2 jobs, 65.' },
    { name: 'Slot taken, look earlier', raw: { deadline: '2, 1, 2, 1, 1', profit: '80, 12, 33, 20, 9' }, why: 'The second job due by 2 finds time 2 taken and moves to time 1: 2 jobs, 113.' },
    { name: 'Single job', raw: { deadline: '1', profit: '5' }, why: 'The smallest case: the one job runs, 1 job, 5.' },
    { name: 'Everything fits', raw: { deadline: '1, 2, 3', profit: '3, 2, 1' }, why: 'Each job has its own slot: all 3 jobs, profit 6.' },
    { name: 'Equal profits', raw: { deadline: '2, 2, 2', profit: '10, 10, 10' }, why: 'Only two slots exist, so two of the three equal jobs run: 2 jobs, 20.' },
  ],
  generate(rand) {
    const n = randInt(rand, 1, 6);
    const dh = rand() < 0.5 ? Math.max(1, Math.ceil(n / 2)) : n;
    const ph = rand() < 0.4 ? 10 : 500;
    return {
      deadline: Array.from({ length: n }, () => randInt(rand, 1, dh)).join(', '),
      profit: Array.from({ length: n }, () => randInt(rand, 1, ph)).join(', '),
    };
  },
};
