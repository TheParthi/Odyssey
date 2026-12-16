import { SQL_PROBLEMS } from '@odyssey/engine-sql';
import { describe, expect, it } from 'vitest';
import { SQL_CATALOGUE } from '../../../content/sql-bank/catalogue.generated.js';
import { sqlItems } from './SqlBankView.js';
import { PROBLEM_FOR_ENTRY } from './status.js';
import { PLACED_BY_HAND, SQL_TOPIC_ORDER, SQL_TOPIC_OTHER, sqlTopicRank, topicOfProblem } from './topics.js';

describe('the topics of the SQL bank', () => {
  const items = sqlItems(SQL_CATALOGUE);

  it('lists every record once, under one named topic', () => {
    expect(items).toHaveLength(SQL_CATALOGUE.length);
    expect(new Set(items.map((i) => i.id)).size).toBe(SQL_CATALOGUE.length);
    for (const i of items) {
      const topic = i.groupPath[0]!;
      if (PROBLEM_FOR_ENTRY.has(i.id)) expect(SQL_TOPIC_ORDER, i.title).toContain(topic);
      else expect(topic, i.title).toBe(SQL_TOPIC_OTHER);
    }
  });

  it('runs in learning order, and from easy to hard inside a topic', () => {
    const ranks = items.map((i) => sqlTopicRank(i.groupPath[0]!) * 10 + (i.difficulty?.tier ?? 4));
    expect(ranks).toEqual([...ranks].sort((a, b) => a - b));
  });

  it('leaves no topic empty', () => {
    const used = new Set(items.map((i) => i.groupPath[0]));
    for (const t of SQL_TOPIC_ORDER) expect(used, t).toContain(t);
  });

  it('places by hand only problems that exist', () => {
    const ids = new Set(SQL_PROBLEMS.map((p) => p.id));
    for (const id of PLACED_BY_HAND.keys()) expect(ids, id).toContain(id);
  });

  it.each([
    ['nth-highest-salary', 'Ranking & Top N'],
    ['monthly-revenue-pivot', 'Pivot & Unpivot'],
    ['customers-without-orders', 'Joins'],
    ['consecutive-numbers', 'Streaks, Gaps & Next Rows'],
    ['org-hierarchy-budgets', 'CTEs & Recursion'],
    ['salary-raise', 'Changing Data'],
    ['large-classes', 'GROUP BY & HAVING'],
  ])('files %s under %s', (id, topic) => {
    expect(topicOfProblem(SQL_PROBLEMS.find((p) => p.id === id)!)).toBe(topic);
  });
});
