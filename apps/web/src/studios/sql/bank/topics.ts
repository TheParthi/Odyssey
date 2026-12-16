import type { SqlProblemDef } from '@odyssey/engine-sql';
import type { SqlCatalogueEntry } from '../../../content/sql-bank/catalogue-source.js';
import { PROBLEM_FOR_ENTRY } from './status.js';

/** The topics of the SQL bank, in the order a learner meets them. */
export const SQL_TOPIC_ORDER = [
  'Filtering & Sorting',
  'NULLs & CASE',
  'Aggregate Functions',
  'GROUP BY & HAVING',
  'Joins',
  'Joining Several Tables',
  'Removing Duplicates',
  'Subqueries',
  'Set Operations',
  'Text Functions',
  'Dates & Times',
  'Pivot & Unpivot',
  'Ranking & Top N',
  'Running Totals & Moving Windows',
  'Streaks, Gaps & Next Rows',
  'CTEs & Recursion',
  'Changing Data',
] as const;
export type SqlTopic = (typeof SQL_TOPIC_ORDER)[number];
/** Where a record with no SQL workspace is listed. */
export const SQL_TOPIC_OTHER = 'More problems';

/** The curriculum area a problem is filed under, where the area is one topic. Area 14 is mixed. */
const BY_AREA: Readonly<Record<number, SqlTopic>> = {
  4: 'Changing Data',
  5: 'Filtering & Sorting',
  6: 'Filtering & Sorting',
  7: 'NULLs & CASE',
  8: 'Filtering & Sorting',
  9: 'Aggregate Functions',
  10: 'GROUP BY & HAVING',
  11: 'Joins',
  12: 'Joining Several Tables',
  13: 'Removing Duplicates',
};

/** What a problem's own concepts and query say it practises. The first rule that fits decides. */
const RULES: ReadonlyArray<readonly [SqlTopic, RegExp]> = [
  ['Changing Data', /^\s*(insert|update|delete)\b/i],
  ['CTEs & Recursion', /with\s+recursive|recursive CTE/i],
  ['Pivot & Unpivot', /\b(un)?pivot/i],
  ['Streaks, Gaps & Next Rows', /island|streak|consecutive|\bin a row\b|\blag\b|\blead\b|the next (row|one)|days running|months running/i],
  ['Running Totals & Moving Windows', /running (total|sum|balance|state)|cumulative|moving (window|average|total)|sliding window|prefix sum/i],
  ['Ranking & Top N', /\brank|row_number|top[- ]?(n|1|\d)\b|top row|per-group maximum|median|latest row|first row per|correlated (max|min)|n-th|second[- ]latest|nth|ties (at the top|are kept|kept)/i],
  ['Text Functions', /regular expression|regexp|string_agg|splitting text|substring|initcap|\bleft\(|\bright\(|lower\(|upper\(|concatenat|\blike\b/i],
  ['Set Operations', /union|intersect|except/i],
  ['Dates & Times', /date_trunc|extract\(|interval|to_char|timestamp|calendar|\bdays?\b|month/i],
  ['Subqueries', /exists|subquer|not in|>= all/i],
];

/** Problems the rules would file by a side detail: placed by what the problem is about. */
const place = (topic: SqlTopic, ids: string) => ids.split(' ').map((id) => [id, topic] as const);
export const PLACED_BY_HAND: ReadonlyMap<string, SqlTopic> = new Map<string, SqlTopic>([
  ...place('Text Functions', 'valid-member-emails simple-dotcom-emails invalid-ipv4-log-counts serial-number-products dna-sample-flags bull-bear-word-file-counts february-2024-top-three-hashtags tweets-breaking-posting-rules users-off-gmail tidy-name-case name-with-profession-initial title-case-words-spaces three-digit-run-products dotcom-domain-email-counts february-2024-top-hashtags monthly-sales-clean-product-names state-cities-matching-first-letter cities-listed-per-state daily-product-list post-topics-by-keyword long-posts'),
  ...place('Pivot & Unpivot', 'monthly-revenue-pivot product-price-per-store-pivot store-price-dynamic-pivot'),
  ...place('Dates & Times', 'weekday-month-date-labels sales-split-by-calendar-year six-minute-interval-orders friday-purchases-november-2023 friday-premium-vip-spend-by-week every-friday-spend-november-2023 weekend-vs-working-tasks warmer-days repeat-purchase-within-week repeat-buyers-within-seven-days rapid-confirmation-requests verified-on-day-after-signup suspicious-bank-accounts overbooked-meeting-weeks install-day-one-retention hopper-monthly-drivers-rides hopper-working-driver-share user-sessions-30-day-window daily-active-users first-login-daily-count employee-task-hours-and-peak-overlap overlapping-shift-pairs deduction-employees-rounded-minutes same-type-sessions-within-12-hours fleet-server-uptime-days'),
  ...place('Streaks, Gaps & Next Rows', 'task-outcome-streaks-2019 log-id-continuous-ranges five-day-login-streak longest-consecutive-day-streak-customers longest-teammate-pass-run consecutive-numbers three-orders-consecutive-years merged-hall-bookings free-seat-streaks coffee-drink-fill-forward'),
  ...place('Ranking & Top N', 'second-highest-salary nth-highest-salary department-top-salary department-top-earners-by-salary dept-second-salary-earners same-person-first-last-call flight-ticket-confirmed-waitlist group-tournament-winners top-three-wineries-by-country points-table-shared-positions split-vote-election-winners school-cutoff-scores'),
  ...place('Running Totals & Moving Windows', 'hopper-rolling-ride-averages steps-three-day-rolling-average'),
  ...place('CTEs & Recursion', 'secret-santa-gift-loops missing-subtask-runs'),
  ...place('Set Operations', 'monthly-approvals-chargebacks busiest-airport-by-traffic platform-spend-split'),
  ...place('Subqueries', 'unstreamed-2021-subscribers symmetric-coordinate-pairs product-yoy-spend-growth strictly-rising-yearly-purchases friend-pages-for-user-one team-size-per-employee winner-university-excellent-count drop-type-one-orders current-salary-text-max missing-customer-ids churn-risk-subscribers'),
  ...place('GROUP BY & HAVING', 'highest-order-customer polarized-book-ratings bought-a-and-b-never-c top-travellers league-statistics-table'),
  ...place('Joins', 'tree-nodes swap-seats order-count project-experience average-selling-price contest-participation most-voted-candidate'),
  ...place('Removing Duplicates', 'discount-eligible-user-ids'),
]);

export function topicOfProblem(p: Pick<SqlProblemDef, 'id' | 'area' | 'concepts' | 'reference'>): SqlTopic {
  const set = PLACED_BY_HAND.get(p.id) ?? BY_AREA[p.area];
  if (set !== undefined) return set;
  // The query first decides by what it does to data; then the concepts, in the order written.
  for (const [topic, rule] of RULES.slice(0, 2)) if (rule.test(p.reference)) return topic;
  const said = p.concepts.join(' ; ');
  for (const [topic, rule] of RULES.slice(1)) if (rule.test(said)) return topic;
  return /\bjoin\b/i.test(p.reference) ? 'Joins' : 'GROUP BY & HAVING';
}

export function sqlTopicOf(e: Pick<SqlCatalogueEntry, 'id'>): string {
  const p = PROBLEM_FOR_ENTRY.get(e.id);
  return p === undefined ? SQL_TOPIC_OTHER : topicOfProblem(p);
}

export function sqlTopicRank(topic: string): number {
  const at = (SQL_TOPIC_ORDER as ReadonlyArray<string>).indexOf(topic);
  return at === -1 ? SQL_TOPIC_ORDER.length : at;
}
