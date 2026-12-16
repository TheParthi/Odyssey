import { describe, expect, it } from 'vitest';
import { SQL_CATALOGUE } from './catalogue.generated.js';
import committedGenerated from './source-check.generated.ts?raw';
import extractRaw from './source/leetcode-index.extract.csv?raw';
import { SOURCE_CHECKS } from './source-check.generated.js';
import { crossCheck, extractFor, parseIndex, renderExtract, renderGenerated } from './source-check.js';

/**
 * The checklist's source references against the committed LeetCode index extract.
 * Expected figures were measured on 2026-12-07 and are pinned so a silent change shows up.
 */
const index = parseIndex(extractRaw);
const refs = SOURCE_CHECKS.flatMap((c) => c.refs);
const count = (s: string) => refs.filter((r) => r.status === s).length;

describe('source cross-check against the LeetCode index', () => {
  it('is what the script would write today', () => {
    expect(committedGenerated).toBe(renderGenerated(crossCheck(SQL_CATALOGUE, index)));
  });

  it('keeps only the rows the checklist cites, and round-trips them', () => {
    expect(extractFor(SQL_CATALOGUE, index)).toEqual(index);
    expect(parseIndex(renderExtract(index))).toEqual(index);
    expect(extractRaw).toMatch(/^# Rows of kaysss\/leetcode-problem-set/);
  });

  it('accounts for every reference of all 377 entries, and for no other entry', () => {
    expect(SOURCE_CHECKS.map((c) => c.id)).toEqual(SQL_CATALOGUE.map((e) => e.id));
    expect(refs).toHaveLength(91 + 324);
  });

  it('finds 305 LeetCode numbers, misses 19, and has no difficulty conflict', () => {
    expect(count('index-match')).toBe(305);
    expect(count('not-in-index')).toBe(19);
    expect(count('index-conflict')).toBe(0);
    expect(count('no-public-index')).toBe(91);
  });

  it('gives a link only for a number the index has, built by the index’s documented rule', () => {
    for (const r of refs) {
      if (r.status === 'index-match' || r.status === 'index-conflict') expect(r.url).toMatch(/^https:\/\/leetcode\.com\/problems\/[a-z0-9-]+\/$/);
      else expect(r.url).toBeUndefined();
    }
  });

  it('flags a checklist title worded differently from the index (39 today), without changing it', () => {
    expect(refs.filter((r) => r.titleDiffers === true)).toHaveLength(39);
    const lc182 = SOURCE_CHECKS.find((c) => c.id === 'lc182')?.refs.find((r) => r.platform === 'LeetCode');
    expect(lc182).toMatchObject({ indexTitle: 'Duplicate Emails', titleDiffers: true, status: 'index-match' });
  });
});
