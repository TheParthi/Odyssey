import { credit } from '../credits.js';
import type { BankProblem, Recorder } from '../types.js';

export interface TopKInput {
  /** Each shard's own results, already sorted by score descending. */
  readonly shards: ReadonlyArray<ReadonlyArray<{ readonly id: string; readonly score: number }>>;
  readonly k: number;
}

export type TopKOutput = ReadonlyArray<{ readonly id: string; readonly score: number; readonly shard: number }>;

export function solve(input: TopKInput, rec: Recorder): TopKOutput {
  if (!Number.isInteger(input.k) || input.k < 1) throw new Error('k must be a whole number ≥ 1');
  const seen = new Set<string>();
  input.shards.forEach((list, s) => list.forEach((r, i) => {
    if (seen.has(r.id)) throw new Error(`id ${r.id} appears on two shards`);
    seen.add(r.id);
    if (i > 0 && r.score > (list[i - 1]?.score ?? Infinity)) throw new Error(`shard ${String(s)} is not sorted by score`);
  }));
  const pos = input.shards.map(() => 0);
  const out: Array<{ id: string; score: number; shard: number }> = [];
  while (out.length < input.k) {
    let best = -1;
    for (let s = 0; s < input.shards.length; s++) {
      const cand = input.shards[s]?.[pos[s] ?? 0];
      const cur = best < 0 ? undefined : input.shards[best]?.[pos[best] ?? 0];
      if (cand !== undefined && (cur === undefined || cand.score > cur.score || (cand.score === cur.score && cand.id < cur.id))) best = s;
    }
    if (best < 0) break;
    const r = input.shards[best]?.[pos[best] ?? 0];
    if (r === undefined) break;
    out.push({ ...r, shard: best });
    pos[best] = (pos[best] ?? 0) + 1;
    rec.step(`Take ${r.id} (${String(r.score)}) from shard ${String(best)}; heads now ${pos.map((p, s) => input.shards[s]?.[p]?.id ?? '—').join(', ')}`, { taken: r.id, pos: [...pos] });
  }
  return out;
}

const s0 = [{ id: 'a', score: 98 }, { id: 'b', score: 70 }, { id: 'c', score: 10 }];
const s1 = [{ id: 'd', score: 95 }, { id: 'e', score: 94 }, { id: 'f', score: 93 }];
const s2 = [{ id: 'g', score: 70 }];

export const p061: BankProblem<TopKInput, TopKOutput> = {
  id: 'sd-061',
  source: { number: 61, title: 'Merge Cross-Shard Top-K Results', section: 'Databases', topics: ['Sharding', 'Scatter-Gather', 'Priority Queue', 'K-Way Merge'], difficulty: 'Medium', access: 'free' },
  credit: credit(61, 'Merge Cross-Shard Top-K Results', 'Databases'),
  statement:
    'A leaderboard is sharded. A query asks every shard for its own top results (each list sorted by score, descending) and must merge them into the global top k: repeatedly take the best head among the lists, ties broken by id. ' +
    'Return the k results with their shard. Refuse unsorted lists and ids on two shards.',
  scenario: 'A game stores players across 3 shards by player id. "Top 5 worldwide" must ask all shards and merge, because the best players are not all on one shard.',
  requirements: ['Each shard is asked for at most k results (enough for the global top k).', 'Merge by score, then id.', 'Fewer than k overall returns what exists.'],
  constraints: ['Lists are given; network calls are not modelled.'],
  input: '{ shards: [{ id, score }][], k }',
  output: '[{ id, score, shard }]',
  concepts: ['scatter-gather', 'k-way merge', 'per-shard limits', 'tail latency of fan-out'],
  prerequisites: ['Merging sorted lists', 'Heaps'],
  intuition: 'Each shard’s list is sorted, so the global best is always one of the shard heads. Keep taking the best head.',
  algorithm: ['Validate.', 'Keep a position per shard.', 'k times: pick the best current head, take it, advance that shard.'],
  pseudocode: ['while len(out) < k:', '  s = argmax over shards of head(s) by (score, -id)', '  if none: break', '  out.append(head(s)); advance(s)'],
  solve,
  code: [
    { src: 'if (i > 0 && r.score > (list[i - 1]?.score ?? Infinity))', what: 'Checks each shard’s list is sorted.', why: 'The merge is only correct on sorted inputs.', how: 'Any increase is an error.' },
    { src: 'cand.score > cur.score || (cand.score === cur.score && cand.id < cur.id)', what: 'Chooses the best head.', why: 'The next global result must be the best remaining anywhere.', how: 'Score first, then id for determinism.', alternative: 'A max-heap of shard heads gives O(log s) per step instead of O(s) — matters with hundreds of shards.' },
    { src: 'if (best < 0) break;', what: 'Stops when all lists are exhausted.', why: 'There may be fewer than k results in total.', how: 'No shard had a head.' },
    { src: 'pos[best] = (pos[best] ?? 0) + 1;', what: 'Advances the shard just used.', why: 'Its next item becomes its new head.', how: 'Other shards keep their heads.' },
  ],
  sample: { shards: [s0, s1, s2], k: 4 },
  cases: [
    { name: 'the best are spread out', kind: 'example', input: { shards: [s0, s1, s2], k: 4 }, expected: [{ id: 'a', score: 98, shard: 0 }, { id: 'd', score: 95, shard: 1 }, { id: 'e', score: 94, shard: 1 }, { id: 'f', score: 93, shard: 1 }], why: 'Shard 1 holds three of the top four.' },
    { name: 'tie broken by id', kind: 'edge', input: { shards: [[{ id: 'z', score: 5 }], [{ id: 'm', score: 5 }]], k: 2 }, expected: [{ id: 'm', score: 5, shard: 1 }, { id: 'z', score: 5, shard: 0 }], why: 'Equal scores: m before z.' },
    { name: 'shards returned too few', kind: 'failure', input: { shards: [[{ id: 'a', score: 98 }], [{ id: 'd', score: 95 }]], k: 3 }, expected: [{ id: 'a', score: 98, shard: 0 }, { id: 'd', score: 95, shard: 1 }], why: 'If each shard was asked for only 1, the global top 3 cannot be complete — ask each for k.' },
  ],
  invalid: [{ name: 'unsorted shard', input: { shards: [[{ id: 'a', score: 1 }, { id: 'b', score: 2 }]], k: 1 }, error: 'not sorted', why: 'Merge needs order.' }],
  failureScenarios: ['The query is as slow as the slowest shard; one overloaded shard delays every leaderboard view.', 'Asking each shard for fewer than k results can silently drop true top results.'],
  alternatives: [
    { name: 'Pre-aggregated global leaderboard', tradeoff: 'One read; must be updated on every score change.' },
    { name: 'Approximate merge with per-shard thresholds', tradeoff: 'Less data transferred; may miss items near the cut-off.' },
  ],
  complexity: { time: 'O(k · s)', space: 'O(s + k)', note: 's shards; a heap makes it O(k log s).' },
  mistakes: ['Concatenating and sorting everything (correct, but wasteful at scale).', 'Asking shards for fewer than k.', 'Unstable tie order between requests.'],
  hints: ['Where must the global best be?', 'After taking it, what changes?', 'What if a shard runs out?'],
  practice: ['Implement the heap version and count comparisons for 100 shards and k = 10.', 'Add pagination: the second page of 4 results.'],
  assessment: [
    { competency: 'conceptual', prompt: 'Why must each shard return k results for a global top k?', answer: 'In the worst case all k global winners are on one shard.', why: 'Correct per-shard limit.' },
    { competency: 'predictive', prompt: 'Shards [9, 1] and [8, 7]. Top 3 scores?', options: ['9, 8, 7', '9, 8, 1', '9, 1, 8'], answer: 0, why: 'Merge by score.' },
  ],
};
