import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../../../content/dsa-bank/catalogue.generated.js';
import { bankItems } from './BankView.js';
import { DSA_TOPIC_ORDER, DSA_TOPIC_OTHER, TOPIC_BY_ID, dsaTopicOf, dsaTopicRank } from './lists.js';

/*
 * The DSA bank is arranged under a fixed list of topics, in the order a learner meets them
 * (owner, 2026-12-14). These tests hold the arrangement to the real catalogue: nothing falls out
 * of the list, no rule names a problem that does not exist, and the bank really comes out in
 * that order.
 */
describe('DSA topics', () => {
  const known = new Set(DSA_TOPIC_ORDER);

  it('names each topic once', () => {
    expect(known.size).toBe(DSA_TOPIC_ORDER.length);
    expect(known.has(DSA_TOPIC_OTHER)).toBe(false);
  });

  it('places every catalogue entry under a topic of the list, none under "More problems"', () => {
    const unplaced = CATALOGUE.filter((e) => !known.has(dsaTopicOf(e))).map((e) => `${e.id} (${e.topic}): ${e.title}`);
    expect(unplaced).toEqual([]);
  });

  it('has no rule for an id the catalogue does not have, and every rule names a topic of the list', () => {
    const ids = new Set(CATALOGUE.map((e) => e.id));
    expect([...TOPIC_BY_ID.keys()].filter((id) => !ids.has(id))).toEqual([]);
    expect([...TOPIC_BY_ID.values()].filter((topic) => !known.has(topic))).toEqual([]);
  });

  it('ranks the topics in the order of the list, and anything else after them', () => {
    expect(DSA_TOPIC_ORDER.map(dsaTopicRank)).toEqual(DSA_TOPIC_ORDER.map((_, i) => i));
    expect(dsaTopicRank(DSA_TOPIC_OTHER)).toBe(DSA_TOPIC_ORDER.length);
  });
});

describe('bankItems', () => {
  const items = bankItems(CATALOGUE);

  it('keeps one row for every catalogue entry', () => {
    expect(items.length).toBe(CATALOGUE.length);
    expect(new Set(items.map((i) => i.id)).size).toBe(CATALOGUE.length);
  });

  it('returns the topics in the order of the list, each as one unbroken run', () => {
    const seen: string[] = [];
    for (const i of items) {
      const topic = i.groupPath[0] ?? '';
      if (seen[seen.length - 1] !== topic) seen.push(topic);
    }
    // One run per topic: a topic that came back after another would appear twice here.
    expect(new Set(seen).size).toBe(seen.length);
    // And the runs stand in the list's order (a topic with no problem is simply absent).
    expect(seen).toEqual(DSA_TOPIC_ORDER.filter((t) => seen.includes(t)));
    expect(seen[0]).toBe(DSA_TOPIC_ORDER[0]);
  });

  it('uses every topic of the list', () => {
    const used = new Set(items.map((i) => i.groupPath[0]));
    expect(DSA_TOPIC_ORDER.filter((t) => !used.has(t))).toEqual([]);
  });

  it('gives each row the same topic as its group, for the topic filter', () => {
    expect(items.filter((i) => i.topics.length !== 1 || i.topics[0] !== i.groupPath[0]).map((i) => i.id)).toEqual([]);
  });
});
