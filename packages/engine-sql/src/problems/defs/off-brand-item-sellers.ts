import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select o.seller_id, count(distinct o.item_id) as num_items
from orders o
join users u on u.seller_id = o.seller_id
join items i on i.item_id = o.item_id
where i.item_brand <> u.favorite_brand
group by o.seller_id
having count(distinct o.item_id) = (select count(distinct o2.item_id)
                                    from orders o2
                                    join users u2 on u2.seller_id = o2.seller_id
                                    join items i2 on i2.item_id = o2.item_id
                                    where i2.item_brand <> u2.favorite_brand
                                    group by o2.seller_id
                                    order by count(distinct o2.item_id) desc
                                    limit 1)
order by o.seller_id;`;

export const offBrandItemSellers: SqlProblemDef = {
  id: 'off-brand-item-sellers',
  title: 'Sellers with the most distinct off-brand items',
  catalogueIds: ['lc2922'],
  interpreted: false,
  area: 10,
  concepts: ['three-table inner join', 'COUNT(DISTINCT …)', 'HAVING compared with the top count', 'ties kept'],
  tables: [
    {
      name: 'users',
      meaning: 'Sellers on a second-hand sports-gear marketplace, each with the brand they say they love most.',
      columns: [
        { name: 'seller_id', type: 'integer', primaryKey: true, meaning: 'Seller number.' },
        { name: 'join_date', type: 'date', meaning: 'When the seller opened their shop.' },
        { name: 'favorite_brand', type: 'text', meaning: 'The brand the seller named as their favourite.' },
      ],
    },
    {
      name: 'items',
      meaning: 'Catalogue items that can be listed on the marketplace.',
      columns: [
        { name: 'item_id', type: 'integer', primaryKey: true, meaning: 'Item number.' },
        { name: 'item_brand', type: 'text', meaning: 'The brand that makes the item.' },
      ],
    },
    {
      name: 'orders',
      meaning: 'Each sale: which seller sold which catalogue item, and when.',
      columns: [
        { name: 'order_id', type: 'integer', primaryKey: true, meaning: 'Order number.' },
        { name: 'order_date', type: 'date', meaning: 'Day the sale happened.' },
        { name: 'item_id', type: 'integer', references: 'items.item_id', meaning: 'The item that was sold.' },
        { name: 'seller_id', type: 'integer', references: 'users.seller_id', meaning: 'The seller who sold it.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Seller 104 sold three different items outside their favourite brand, more than anyone else, so they are the only answer with num_items 3.',
      rows: {
        users: [
          [101, '2023-02-14', 'Kestrel'],
          [102, '2023-05-03', 'Northpeak'],
          [103, '2023-09-21', 'Kestrel'],
          [104, '2024-01-08', 'Velo'],
        ],
        items: [
          [501, 'Kestrel'],
          [502, 'Northpeak'],
          [503, 'Velo'],
          [504, 'Kestrel'],
          [505, 'Ardent'],
        ],
        orders: [
          [9001, '2024-06-02', 501, 101],
          [9002, '2024-06-03', 502, 101],
          [9003, '2024-06-05', 502, 102],
          [9004, '2024-06-05', 503, 102],
          [9005, '2024-06-07', 504, 103],
          [9006, '2024-06-08', 501, 104],
          [9007, '2024-06-09', 502, 104],
          [9008, '2024-06-11', 505, 104],
          [9009, '2024-06-12', 503, 104],
        ],
      },
    },
    {
      id: 'tie-and-repeats',
      name: 'A tie, and one seller repeating the same item',
      why: 'Seller 202 sold the same off-brand item four times, which counts once; sellers 201 and 203 tie on two distinct items, and both must be kept.',
      rows: {
        users: [
          [201, '2022-11-30', 'Ardent'],
          [202, '2023-03-17', 'Ardent'],
          [203, '2023-07-01', 'Northpeak'],
        ],
        items: [
          [601, 'Kestrel'],
          [602, 'Velo'],
          [603, 'Northpeak'],
          [604, 'Ardent'],
        ],
        orders: [
          [7001, '2024-08-01', 601, 201],
          [7002, '2024-08-02', 602, 201],
          [7003, '2024-08-02', 604, 201],
          [7004, '2024-08-03', 603, 202],
          [7005, '2024-08-04', 603, 202],
          [7006, '2024-08-05', 603, 202],
          [7007, '2024-08-06', 603, 202],
          [7008, '2024-08-06', 601, 203],
          [7009, '2024-08-07', 604, 203],
          [7010, '2024-08-08', 603, 203],
        ],
      },
    },
    {
      id: 'only-favourites-sold',
      name: 'Everyone sells only their favourite brand',
      why: 'Every sale is of the seller’s own favourite brand, so no seller has any off-brand item and the answer is empty rather than a seller with 0.',
      rows: {
        users: [
          [301, '2024-02-02', 'Velo'],
          [302, '2024-02-20', 'Kestrel'],
        ],
        items: [
          [701, 'Velo'],
          [702, 'Kestrel'],
        ],
        orders: [
          [8001, '2024-09-10', 701, 301],
          [8002, '2024-09-11', 702, 302],
          [8003, '2024-09-12', 701, 301],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['seller_id', 'num_items'],
      rows: [[104, 3]],
    },
    'tie-and-repeats': {
      columns: ['seller_id', 'num_items'],
      rows: [[201, 2], [203, 2]],
    },
    'only-favourites-sold': {
      columns: ['seller_id', 'num_items'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each qualifying seller and how many different off-brand items they sold.',
      why: 'The question ranks sellers by distinct items, so a repeated sale of one item must count once.',
      how: 'Seller 104 sold items 501, 502, 505 and 503; 503 is Velo, their favourite, so three distinct off-brand items remain.',
      alternatives: 'count(o.item_id) would count sales instead of items and reward repeat sales of the same item.',
      tradeoff: 'COUNT(DISTINCT) needs a sort or hash per group, a small price for the right meaning.',
      when: 'Counting variety (how many different things) rather than volume.',
    },
    {
      line: 2,
      what: 'Reads every sale from the orders table, calling it o.',
      why: 'Sales link a seller to an item, so they are the starting point of the count.',
      how: 'The sample has nine sales by four sellers.',
      alternatives: 'Starting from users with LEFT JOINs would include sellers with no sales, who can never be the top anyway.',
      tradeoff: 'Inner joins from orders keep only rows that can contribute to a count.',
      when: 'Counts that only make sense where an event happened.',
    },
    {
      line: 3,
      what: 'Attaches the seller’s row to each sale to get their favourite brand.',
      why: 'Whether an item is off-brand depends on who sold it.',
      how: 'Sale 9006 by seller 104 gets favourite_brand Velo.',
      alternatives: 'join users u using (seller_id) is the same join written more briefly.',
      tradeoff: 'An explicit ON clause keeps both sides visible, which helps when the names differ.',
      when: 'Bringing a person’s attribute next to each of their events.',
    },
    {
      line: 4,
      what: 'Attaches the item’s row to each sale to get its brand.',
      why: 'The brand lives on items, not on orders.',
      how: 'Sale 9006 sold item 501, whose brand is Kestrel.',
      alternatives: 'A correlated subquery in WHERE could look up the brand, but the join is clearer.',
      tradeoff: 'The join is cheap through the item key.',
      when: 'Looking up an attribute of the thing an event refers to.',
    },
    {
      line: 5,
      what: 'Keeps only sales whose item brand is not the seller’s favourite.',
      why: 'Only items outside the favourite brand count for this question.',
      how: 'Sale 9009 (item 503, Velo) by seller 104 whose favourite is Velo is dropped; 9006 (Kestrel) stays.',
      alternatives: 'is distinct from would also treat NULL brands as different, which matters only if brands can be NULL.',
      tradeoff: 'Here brands are never NULL, so <> is enough and matches the source.',
      when: 'Filtering joined rows by comparing columns from two tables.',
    },
    {
      line: 6,
      what: 'Makes one group per seller.',
      why: 'The count of distinct off-brand items is per seller.',
      how: 'Seller 104’s three remaining sales form one group; seller 103 has none left and forms no group.',
      alternatives: 'Grouping by u.seller_id is the same, since the join makes the two equal.',
      tradeoff: 'Grouping by the column that is selected keeps the select list valid.',
      when: 'Per-entity counts after joins.',
    },
    {
      line: 7,
      what: 'Keeps a seller only when their count equals the highest count of any seller.',
      why: 'Ties must all be kept, so the comparison is with the top value, not with a LIMIT 1 on sellers.',
      how: 'Seller 104 has 3, and the subquery returns 3; sellers 101 and 102 with 1 each are dropped.',
      alternatives: 'count(distinct o.item_id) >= all (select …) expresses the same test without ORDER BY and LIMIT.',
      tradeoff: 'The subquery repeats the joins; a CTE would compute the counts once but is not a single SELECT.',
      when: 'Keeping every group that reaches the maximum.',
    },
    {
      line: 8,
      what: 'Starts the subquery that recomputes every seller’s distinct off-brand count, reading orders as o2.',
      why: 'The highest count must be found over all sellers, independent of the outer group.',
      how: 'It reads the same nine sample sales again.',
      alternatives: 'A CTE named once and read twice avoids repeating this block.',
      tradeoff: 'Repetition is verbose but keeps the reference to one statement the trace can draw.',
      when: 'Comparing each group with a statistic over all groups.',
    },
    {
      line: 9,
      what: 'Joins each sale in the subquery to its seller’s favourite brand.',
      why: 'The subquery must apply exactly the same rule as the outer query.',
      how: 'Sale 9003 by seller 102 gets favourite Northpeak.',
      alternatives: 'join users u2 using (seller_id) is the shorter equivalent.',
      tradeoff: 'Fresh aliases (o2, u2, i2) keep the subquery independent of the outer rows.',
      when: 'Uncorrelated subqueries that repeat a filter.',
    },
    {
      line: 10,
      what: 'Joins each sale in the subquery to its item’s brand.',
      why: 'The off-brand test needs the item’s brand here too.',
      how: 'Sale 9003 sold item 502, brand Northpeak.',
      alternatives: 'join items i2 using (item_id) is the same join.',
      tradeoff: 'Same cost as the outer join, paid once for the whole subquery.',
      when: 'Whenever the subquery needs the same attributes as the outer query.',
    },
    {
      line: 11,
      what: 'Applies the same off-brand filter inside the subquery.',
      why: 'Without it the top count would include favourite-brand items and be too high.',
      how: 'Sale 9003 (Northpeak item, Northpeak fan) is dropped, leaving seller 102 one off-brand item.',
      alternatives: 'Leaving out this filter would make the maximum 4 (seller 104 with all items) and nobody would match.',
      tradeoff: 'Keeping both filters identical is the main risk of the repeated block.',
      when: 'Any subquery that must measure the same thing as the outer query.',
    },
    {
      line: 12,
      what: 'Makes one group per seller inside the subquery.',
      why: 'Each seller’s distinct count is a candidate for the maximum.',
      how: 'Sample counts: seller 101 → 1, 102 → 1, 103 has no rows left, 104 → 3.',
      alternatives: 'select max(c) over these counts would need a derived table, which the trace does not draw.',
      tradeoff: 'ORDER BY … LIMIT 1 over groups gives the maximum without nesting aggregates.',
      when: 'Finding the top of a per-group statistic.',
    },
    {
      line: 13,
      what: 'Sorts the per-seller counts from highest to lowest.',
      why: 'The first row after this sort holds the highest count.',
      how: 'The counts come out as 3, 1, 1, so the first row holds 3.',
      alternatives: 'order by 1 desc sorts by the only selected column.',
      tradeoff: 'Only the value is used, so ties at the top do not matter here.',
      when: 'Picking an extreme value from grouped results.',
    },
    {
      line: 14,
      what: 'Keeps only the first, highest count, so the subquery returns one value.',
      why: 'The HAVING comparison needs a single number.',
      how: 'The subquery returns 3 in the sample; when no seller has an off-brand item it returns no row and the comparison is NULL.',
      alternatives: 'max() over a derived table returns the same single value.',
      tradeoff: 'A scalar subquery with no row gives NULL, which correctly keeps nobody.',
      when: 'Scalar subqueries built from a grouped, sorted list.',
    },
    {
      line: 15,
      what: 'Lists the winning sellers by number and ends the statement.',
      why: 'The question asks for seller_id ascending, and each seller appears once.',
      how: 'In the tie case sellers 201 and 203 come out in that order.',
      alternatives: 'order by 1 is the positional form.',
      tradeoff: 'Ordering by the key is fully deterministic.',
      when: 'Lists of tied winners that must read the same on every run.',
    },
  ],
  alternatives: [
    {
      name: 'CTE with the counts computed once',
      sql: `with counts as (
  select o.seller_id, count(distinct o.item_id) as num_items
  from orders o
  join users u on u.seller_id = o.seller_id
  join items i on i.item_id = o.item_id
  where i.item_brand <> u.favorite_brand
  group by o.seller_id
)
select seller_id, num_items
from counts
where num_items = (select max(num_items) from counts)
order by seller_id;`,
      verdict: 'equivalent',
      explanation: 'The per-seller counts are named once, then filtered against their own maximum.',
      readability: 'The clearest form: the rule is written once.',
      performance: 'The joins run once instead of twice.',
      prefer: 'In practice; the reference repeats the block only so the trace can draw a single SELECT.',
    },
    {
      name: 'Counting sales instead of distinct items',
      sql: `select o.seller_id, count(o.item_id) as num_items
from orders o
join users u on u.seller_id = o.seller_id
join items i on i.item_id = o.item_id
where i.item_brand <> u.favorite_brand
group by o.seller_id
having count(o.item_id) = (select count(o2.item_id)
                           from orders o2
                           join users u2 on u2.seller_id = o2.seller_id
                           join items i2 on i2.item_id = o2.item_id
                           where i2.item_brand <> u2.favorite_brand
                           group by o2.seller_id
                           order by count(o2.item_id) desc
                           limit 1)
order by o.seller_id;`,
      verdict: 'differs',
      differsOn: ['tie-and-repeats'],
      explanation: 'Seller 202’s four sales of the same item count as 4 and beat the real winners.',
      readability: 'Looks the same apart from one word.',
      performance: 'Slightly cheaper, since no de-duplication is needed.',
      prefer: 'The reference: the question is about different items.',
    },
  ],
  debugging: [
    {
      name: 'LIMIT 1 drops tied sellers',
      sql: `select o.seller_id, count(distinct o.item_id) as num_items
from orders o
join users u on u.seller_id = o.seller_id
join items i on i.item_id = o.item_id
where i.item_brand <> u.favorite_brand
group by o.seller_id
order by num_items desc, o.seller_id
limit 1;`,
      errorPattern: null,
      differsOn: ['tie-and-repeats'],
      what: 'No error; only one seller is returned even when two share the top count.',
      where: '`limit 1` on the outer query.',
      why: 'LIMIT keeps a number of rows, not every row with the top value.',
      diagnose: 'Build a tie and see one of the tied sellers disappear.',
      fix: 'Compare each seller’s count with the maximum in HAVING.',
      prevent: 'When the question says “ties kept”, never pick winners with LIMIT.',
    },
    {
      name: 'Alias in HAVING',
      sql: `select o.seller_id, count(distinct o.item_id) as num_items
from orders o
join users u on u.seller_id = o.seller_id
join items i on i.item_id = o.item_id
where i.item_brand <> u.favorite_brand
group by o.seller_id
having num_items >= 2
order by o.seller_id;`,
      errorPattern: 'column "num_items" does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`having num_items …`.',
      why: 'HAVING is evaluated before SELECT names its outputs, so PostgreSQL does not know the alias there (MySQL allows it).',
      diagnose: 'An error saying column num_items does not exist.',
      fix: 'Repeat the aggregate: having count(distinct o.item_id) …',
      prevent: 'Use output aliases only in ORDER BY.',
    },
  ],
  experiments: [
    {
      name: 'Seller 102 catches up',
      hypothesis: 'Selling items 501 (Kestrel) and 505 (Ardent) lifts seller 102 from 1 to 3 distinct off-brand items, tying with seller 104, so both are returned.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: [
        "insert into orders (order_id, order_date, item_id, seller_id) values (9010, '2024-06-13', 501, 102)",
        "insert into orders (order_id, order_date, item_id, seller_id) values (9011, '2024-06-14', 505, 102)",
      ],
      why: 'Seller 102’s favourite is Northpeak, so 503, 501 and 505 all count: 3, equal to the maximum.',
      conclusion: 'Comparing with the top value in HAVING keeps every tied seller automatically.',
      changesResult: true,
    },
    {
      name: 'A repeat sale of an already counted item',
      hypothesis: 'Seller 104 selling item 502 again does not change their distinct count of 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into orders (order_id, order_date, item_id, seller_id) values (9012, '2024-06-14', 502, 104)"],
      why: 'COUNT(DISTINCT item_id) counts item 502 once however often it is sold.',
      conclusion: 'Volume and variety are different questions; DISTINCT chooses variety.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A second-hand sports-gear marketplace wants to celebrate the seller who stocks the widest range outside their own favourite brand, to feature them as an “all-rounder”.',
    statement: 'For each seller, count the distinct items they sold whose brand differs from their favourite brand. Return seller_id and num_items for every seller whose count is the highest, ordered by seller_id.',
    objective: 'Join three tables, count distinct items per seller under a cross-table filter, and keep every seller tied at the top.',
    assumptions: ['There is no date filter: every order counts (confirmed on the doocs page).', 'Brands are never NULL.', 'A seller with no off-brand items is never in the answer, even if nobody has any.'],
    intuition: 'First throw away every sale of the seller’s favourite brand; what is left are the off-brand sales. Count different items per seller, then keep those whose count equals the best count.',
    construction: ['Join orders to users and items.', 'Keep rows where item_brand <> favorite_brand.', 'Group by seller and count distinct item_id.', 'In HAVING, compare with the top count from a subquery.', 'Order by seller_id.'],
    processing: 'FROM orders → JOIN users → JOIN items → WHERE off-brand → GROUP BY seller → COUNT(DISTINCT) → HAVING = (subquery: same steps, ORDER BY count DESC LIMIT 1) → SELECT → ORDER BY seller_id.',
    complexity: 'The joins and grouping run twice (outer query and subquery): O(n log n) each with sorting for DISTINCT.',
    mistakes: ['COUNT instead of COUNT(DISTINCT).', 'LIMIT 1 that loses tied sellers.', 'Using an output alias in HAVING.'],
    hints: ['Which table holds the favourite brand, and which the item’s brand?', 'How do you count different items rather than sales?', 'How do you keep every seller with the top count?'],
    edgeCases: ['Two sellers tied at the top.', 'The same item sold many times.', 'A seller who only sells their favourite brand.', 'Nobody has an off-brand sale: empty.'],
    postgresNotes: ['MySQL lets HAVING use a SELECT alias; PostgreSQL does not, so repeat the aggregate.', 'Both databases accept <> and != for “not equal”.'],
    practice: 'Also return the seller’s favourite brand and only count sales from the last 90 days before a given date.',
  },
};
