import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select 'prime_eligible' as item_type,
       coalesce(count(*) * floor(500000 / nullif(sum(square_footage), 0)), 0)::integer as item_count
from inventory
where item_type = 'prime_eligible'
union all
select 'not_prime',
       coalesce(count(*) * floor(
         coalesce((select mod(500000, sum(p.square_footage)) from inventory p where p.item_type = 'prime_eligible'), 500000)
         / nullif(sum(square_footage), 0)), 0)::integer
from inventory
where item_type = 'not_prime'
order by item_count desc, item_type desc;`;

export const maximizeItemsPrimeFirstWarehouse: SqlProblemDef = {
  id: 'maximize-items-prime-first-warehouse',
  title: 'Fill a warehouse with prime sets first, then non-prime sets',
  catalogueIds: ['lc3052'],
  interpreted: false,
  area: 14,
  concepts: ['aggregate without GROUP BY always returns one row', 'FLOOR for whole sets', 'MOD for the space left over', 'UNION ALL for two fixed categories', 'NULLIF to avoid dividing by zero'],
  tables: [
    {
      name: 'inventory',
      meaning: 'The catalogue of items a regional fulfilment centre can stock, one row per distinct item with the floor space one unit needs.',
      columns: [
        { name: 'item_id', type: 'integer', primaryKey: true, meaning: 'Catalogue number of the item.' },
        { name: 'item_type', type: 'text', meaning: "'prime_eligible' for items sold with fast delivery, 'not_prime' for everything else." },
        { name: 'item_category', type: 'text', meaning: 'Department the item belongs to, such as Kitchen or Garden.' },
        { name: 'square_footage', type: 'numeric(8,2)', meaning: 'Floor space, in square feet, that one unit of the item takes up.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Three prime items take 200.50 sq ft per set, so 2493 whole sets fit (7479 items) and 153.50 sq ft is left; two non-prime items take 75.25 per set, so 2 sets (4 items) fit in what remains.',
      rows: {
        inventory: [
          [1, 'prime_eligible', 'Kitchen', 120.5],
          [2, 'not_prime', 'Garden', 40.0],
          [3, 'prime_eligible', 'Electronics', 64.25],
          [4, 'not_prime', 'Furniture', 35.25],
          [5, 'prime_eligible', 'Books', 15.75],
        ],
      },
    },
    {
      id: 'exact-fill',
      name: 'Prime sets fill the floor exactly',
      why: 'A prime set of 250.00 sq ft divides 500,000 exactly, so 2000 sets use every square foot and the non-prime count must be 0, not missing.',
      rows: {
        inventory: [
          [11, 'prime_eligible', 'Toys', 150.0],
          [12, 'prime_eligible', 'Toys', 100.0],
          [13, 'not_prime', 'Garden', 30.0],
          [14, 'not_prime', 'Hardware', 12.5],
        ],
      },
    },
    {
      id: 'no-prime-items',
      name: 'Only non-prime items',
      why: 'With no prime items the prime count is 0 and the whole 500,000 sq ft goes to non-prime sets, so not_prime ranks first by count.',
      rows: {
        inventory: [
          [21, 'not_prime', 'Furniture', 80.0],
          [22, 'not_prime', 'Furniture', 120.0],
          [23, 'not_prime', 'Garden', 50.0],
        ],
      },
    },
    {
      id: 'empty-catalogue',
      name: 'Empty catalogue',
      why: 'Both categories must still be listed, each with 0 items, even when the inventory table has no rows at all.',
      rows: { inventory: [] },
    },
  ],
  fixedRows: 2,
  orderMatters: true,
  traceRefused: 'This statement is not a single SELECT',
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['item_type', 'item_count'],
      rows: [['prime_eligible', 7479], ['not_prime', 4]],
    },
    'exact-fill': {
      columns: ['item_type', 'item_count'],
      rows: [['prime_eligible', 4000], ['not_prime', 0]],
    },
    'no-prime-items': {
      columns: ['item_type', 'item_count'],
      rows: [['not_prime', 6000], ['prime_eligible', 0]],
    },
    'empty-catalogue': {
      columns: ['item_type', 'item_count'],
      rows: [['prime_eligible', 0], ['not_prime', 0]],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts the prime row and writes its category label as a constant.',
      why: 'The answer always has a prime_eligible row, even when no prime item exists.',
      how: "Every row of this half is labelled 'prime_eligible', whatever the inventory holds.",
      alternatives: 'Selecting item_type and grouping by it would lose a category that has no rows.',
      tradeoff: 'A constant label is rigid but guarantees the category is always present.',
      when: 'Reports that must list fixed categories, including ones with zero.',
    },
    {
      line: 2,
      what: 'Counts prime items times the number of whole prime sets that fit in 500,000 sq ft.',
      why: 'Prime items are stocked as complete sets first, so only whole sets count.',
      how: 'The sample prime set is 200.50 sq ft: floor(500000 / 200.50) = 2493 sets, times 3 items = 7479.',
      alternatives: 'A CTE could compute the set size once and both halves could read it.',
      tradeoff: 'nullif and coalesce make the empty case return 0 instead of an error or NULL.',
      when: 'Any packing question where only complete bundles count.',
    },
    {
      line: 3,
      what: 'Reads the inventory catalogue for the prime half of the answer.',
      why: 'The size of a prime set is the sum of all prime items in the catalogue.',
      how: 'The sample catalogue has five items, three of them prime eligible.',
      alternatives: 'A single scan with FILTER clauses could serve both halves at once.',
      tradeoff: 'Two scans of a small table are clearer than one clever pass.',
      when: 'Each half of a UNION reads the rows it needs on its own.',
    },
    {
      line: 4,
      what: 'Keeps only the prime eligible items for this half of the answer.',
      why: 'The prime set is made only of prime eligible items, nothing else.',
      how: 'Items 1, 3 and 5 pass; items 2 and 4 are left for the second half.',
      alternatives: "sum(square_footage) filter (where item_type = 'prime_eligible') does the same without WHERE.",
      tradeoff: 'WHERE keeps the aggregate simple; FILTER allows several in one query.',
      when: 'An aggregate restricted to one category.',
    },
    {
      line: 5,
      what: 'Glues the non-prime row underneath the prime row.',
      why: 'The two counts come from different rules, so each is its own SELECT.',
      how: 'The result has exactly two rows: one from each half of the UNION ALL.',
      alternatives: 'UNION (without ALL) would also work but pays for a pointless duplicate check.',
      tradeoff: 'UNION ALL is cheaper and the two rows can never be duplicates anyway.',
      when: 'Combining fixed category rows computed in different ways.',
    },
    {
      line: 6,
      what: 'Starts the non-prime row with its constant category label.',
      why: 'The not_prime row must appear even when the count is 0.',
      how: "The label 'not_prime' takes the column name item_type from the first half.",
      alternatives: 'Writing an alias here is allowed but ignored: the first SELECT names the columns.',
      tradeoff: 'Leaving the alias out keeps it clear where column names come from.',
      when: 'Second and later branches of a UNION.',
    },
    {
      line: 7,
      what: 'Multiplies the number of non-prime items by the whole non-prime sets that fit.',
      why: 'Non-prime items are also stocked as complete sets, using only leftover space.',
      how: 'In the sample 2 non-prime items times floor(153.50 / 75.25) = 2 sets gives 4.',
      alternatives: 'cnt * ((remaining / size)::int) would round instead of truncating, which is wrong.',
      tradeoff: 'floor truncates toward zero, which is right for counting sets that fit.',
      when: 'Counting whole units that fit in a remaining capacity.',
    },
    {
      line: 8,
      what: 'Works out the space left after the prime sets, or 500,000 when there are none.',
      why: 'Non-prime sets only get what the prime sets did not use.',
      how: 'mod(500000, 200.50) = 153.50 in the sample; with no prime items the subquery is NULL and coalesce gives 500000.',
      alternatives: '500000 - floor(500000 / s) * s is the same leftover written out in full.',
      tradeoff: 'mod is short, but the coalesce default must be remembered for the no-prime case.',
      when: 'Leftover capacity after a greedy first allocation.',
    },
    {
      line: 9,
      what: 'Divides the leftover space by the size of one non-prime set.',
      why: 'The number of non-prime sets is the leftover space over the set size.',
      how: 'The sample non-prime set is 40.00 + 35.25 = 75.25 sq ft; 153.50 / 75.25 = 2.04.',
      alternatives: 'Without nullif an empty non-prime catalogue would divide by NULL anyway, but nullif makes it explicit.',
      tradeoff: 'nullif protects against a zero total, the coalesce turns NULL into 0.',
      when: 'Every division by a sum that may be empty or zero.',
    },
    {
      line: 10,
      what: 'Reads the inventory again for the non-prime half.',
      why: 'The non-prime set size and item count come from different rows.',
      how: 'All five sample items are scanned; the WHERE below keeps two.',
      alternatives: 'A join to a one-row CTE is the doocs-style way to share the prime totals.',
      tradeoff: 'A correlated-free scalar subquery keeps this a plain SELECT.',
      when: 'Second branch of a UNION reading the same table.',
    },
    {
      line: 11,
      what: 'Keeps only the non-prime items for the second row.',
      why: 'The non-prime set is made of the not_prime items alone.',
      how: 'Items 2 and 4 pass, with 40.00 and 35.25 square feet.',
      alternatives: "item_type <> 'prime_eligible' would also catch misspelled categories, which may not be wanted.",
      tradeoff: 'Naming the category exactly matches the question most literally.',
      when: 'Splitting a table into two named categories.',
    },
    {
      line: 12,
      what: 'Puts the larger count first, and prime_eligible first if the counts tie.',
      why: 'The question asks for item_count descending, and a tie needs a fixed order.',
      how: 'Sample: 7479 before 4. In the empty catalogue both are 0 and item_type desc puts prime_eligible first.',
      alternatives: 'A CASE on item_type as the tie-breaker would not rely on alphabetical order.',
      tradeoff: "Alphabetical desc works because 'prime_eligible' sorts after 'not_prime'.",
      when: 'Any ORDER BY whose first key can tie.',
    },
  ],
  alternatives: [
    {
      name: 'Shared totals in a CTE',
      sql: `with prime as (
  select count(*) as cnt, sum(square_footage) as total
  from inventory
  where item_type = 'prime_eligible'
)
select 'prime_eligible' as item_type,
       coalesce(cnt * floor(500000 / nullif(total, 0)), 0)::integer as item_count
from prime
union all
select 'not_prime',
       coalesce(count(i.item_id) * floor(coalesce(mod(500000, max(p.total)), 500000) / nullif(sum(i.square_footage), 0)), 0)::integer
from prime p
left join inventory i on i.item_type = 'not_prime'
order by item_count desc, item_type desc;`,
      verdict: 'equivalent',
      explanation: 'The prime count and set size are computed once in a CTE, and the non-prime half reads the leftover from it.',
      readability: 'Names the prime totals, which makes the second half easier to follow.',
      performance: 'One fewer scan of inventory; the same on a small table.',
      prefer: 'This in production code; the reference keeps to one statement without WITH.',
    },
    {
      name: 'Non-prime sets ignore the prime sets',
      sql: `select 'prime_eligible' as item_type,
       coalesce(count(*) * floor(500000 / nullif(sum(square_footage), 0)), 0)::integer as item_count
from inventory
where item_type = 'prime_eligible'
union all
select 'not_prime',
       coalesce(count(*) * floor(500000 / nullif(sum(square_footage), 0)), 0)::integer
from inventory
where item_type = 'not_prime'
order by item_count desc, item_type desc;`,
      verdict: 'differs',
      differsOn: ['sample', 'exact-fill'],
      explanation: 'It gives non-prime items the whole warehouse, as if prime items took no space at all.',
      readability: 'Simpler and symmetrical, which is exactly why it is tempting.',
      performance: 'Slightly cheaper: no subquery.',
      prefer: 'The reference: prime sets are stocked first and non-prime only gets the leftover.',
    },
  ],
  debugging: [
    {
      name: 'Forgetting FLOOR',
      sql: `select 'prime_eligible' as item_type,
       coalesce(count(*) * 500000 / nullif(sum(square_footage), 0), 0) as item_count
from inventory
where item_type = 'prime_eligible'
union all
select 'not_prime',
       coalesce(count(*) * coalesce((select mod(500000, sum(p.square_footage)) from inventory p where p.item_type = 'prime_eligible'), 500000) / nullif(sum(square_footage), 0), 0)
from inventory
where item_type = 'not_prime'
order by item_count desc, item_type desc;`,
      errorPattern: null,
      differsOn: ['sample'],
      what: 'No error, but the counts have long fractional parts such as 7481.296...',
      where: 'count(*) * 500000 / sum(...) divides without truncating to whole sets.',
      why: 'Numeric division in PostgreSQL keeps the fraction, and a fraction of a set is not stockable.',
      diagnose: 'Item counts that are not whole numbers, or larger than whole sets allow.',
      fix: 'Wrap the division in floor() before multiplying by the item count.',
      prevent: 'When counting things that must be complete, truncate before you multiply.',
    },
    {
      name: 'MySQL IF() and IFNULL',
      sql: `select 'prime_eligible' as item_type,
       if(sum(square_footage) is null, 0, count(*) * floor(500000 / sum(square_footage))) as item_count
from inventory
where item_type = 'prime_eligible';`,
      errorPattern: 'function if\\(.*\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: 'The IF(condition, a, b) call.',
      why: 'IF() is a MySQL function; PostgreSQL has no such function and spells it CASE WHEN.',
      diagnose: 'A “function if(...) does not exist” error.',
      fix: 'Use CASE WHEN ... THEN ... ELSE ... END, or COALESCE with NULLIF as the reference does.',
      prevent: 'Translate IF and IFNULL to CASE and COALESCE when moving MySQL queries.',
    },
  ],
  experiments: [
    {
      name: 'Drop the smaller non-prime item',
      hypothesis: 'A smaller non-prime set (40.00 sq ft) fits 3 times into the 153.50 sq ft left, so the not_prime count becomes 3.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['delete from inventory where item_id = 4'],
      why: 'With only item 2 left, one set is one item of 40.00: floor(153.50 / 40.00) = 3 sets of 1 item.',
      conclusion: 'The non-prime count depends on both the item count and the set size, not on either alone.',
      changesResult: true,
    },
    {
      name: 'Make a non-prime item slightly bigger',
      hypothesis: 'Raising item 4 from 35.25 to 36.00 sq ft makes the set 76.00, which still fits twice in 153.50.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ['update inventory set square_footage = 36.00 where item_id = 4'],
      why: 'floor(153.50 / 76.00) is still 2, so the not_prime count stays 4.',
      conclusion: 'FLOOR hides small size changes until a whole set no longer fits.',
      changesResult: false,
    },
  ],
  teaching: {
    scenario: 'A fulfilment centre with 500,000 square feet of floor stocks its fast-delivery (prime) items first, in complete sets, and then fills whatever floor is left with sets of the other items.',
    statement: 'A set is one unit of every item of a type. Stock as many whole prime_eligible sets as fit in 500,000 sq ft, then as many whole not_prime sets as fit in the space left. Return item_type and item_count (items stocked of that type), both rows always present, ordered by item_count descending.',
    objective: 'Combine aggregates, FLOOR and MOD to model a greedy packing rule, and always return both categories.',
    assumptions: [
      'A set contains exactly one unit of every item of that type, as the doocs example (555.20 sq ft per prime set) shows.',
      'If there are no not_prime items, or no space is left, the not_prime count is 0; if there are no prime items, all 500,000 sq ft go to not_prime sets.',
      'On a tie in item_count, prime_eligible is listed first.',
      'square_footage is always positive.',
    ],
    intuition: 'Add up the floor space of one prime set, see how many whole sets fit, and multiply by the number of prime items. Whatever is left over is the floor the non-prime sets share in the same way.',
    construction: [
      'Sum prime square footage and count prime items.',
      'Whole prime sets = floor(500000 / prime total); prime items = count times sets.',
      'Leftover = mod(500000, prime total), or 500000 when there are no prime items.',
      'Non-prime items = non-prime count times floor(leftover / non-prime total).',
      'Put the two rows together with UNION ALL and order by count descending.',
    ],
    processing: 'Each branch: FROM inventory → WHERE type → aggregate (one row even when empty) → SELECT expressions; then UNION ALL → ORDER BY item_count desc, item_type desc.',
    complexity: 'Three scans of a small table (two branches and the subquery), O(n) overall with no sorting beyond two rows.',
    mistakes: [
      'Forgetting FLOOR, which gives fractional item counts.',
      'Giving non-prime items the whole warehouse instead of the leftover.',
      'Using GROUP BY item_type, which loses a category with no rows.',
      'Dividing by an empty sum without NULLIF and COALESCE.',
    ],
    hints: [
      'How many square feet does one complete prime set need?',
      'What does mod(500000, set size) tell you?',
      'Which aggregate query returns a row even when no rows match?',
    ],
    edgeCases: [
      'Prime sets fill the floor exactly: not_prime is 0.',
      'No prime items: all space goes to not_prime, which then ranks first.',
      'Empty catalogue: both rows with 0.',
    ],
    postgresNotes: [
      'PostgreSQL integer / integer truncates (5/2 = 2) while MySQL returns a decimal; here square_footage is numeric, so the division keeps its fraction until FLOOR cuts it.',
      'MySQL IF() and IFNULL() become CASE and COALESCE in PostgreSQL.',
      'MySQL’s 500000 % s works in PostgreSQL too, but mod() reads more clearly with numeric values.',
    ],
    practice: 'Also return how many square feet stay empty after both kinds of sets have been stocked.',
  },
};
