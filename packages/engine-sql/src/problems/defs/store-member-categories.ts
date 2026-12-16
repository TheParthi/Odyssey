import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select m.member_id,
       m.name,
       case
         when count(v.visit_id) = 0 then 'Bronze'
         when 100.0 * count(p.visit_id) / count(v.visit_id) >= 80 then 'Diamond'
         when 100.0 * count(p.visit_id) / count(v.visit_id) >= 50 then 'Gold'
         else 'Silver'
       end as category
from members m
left join visits v on v.member_id = m.member_id
left join purchases p on p.visit_id = v.visit_id
group by m.member_id, m.name;`;

export const storeMemberCategories: SqlProblemDef = {
  id: 'store-member-categories',
  title: 'Loyalty tier of each store member',
  catalogueIds: ['lc2051'],
  interpreted: false,
  area: 11,
  concepts: ['two LEFT JOINs keep members with no visits', 'COUNT of a column skips NULLs', 'CASE turns a rate into a label', 'numeric division for a percentage'],
  tables: [
    {
      name: 'members',
      meaning: 'People enrolled in a garden centre’s loyalty scheme.',
      columns: [
        { name: 'member_id', type: 'integer', primaryKey: true, meaning: 'Loyalty card number.' },
        { name: 'name', type: 'text', meaning: 'Member’s name as printed on the card.' },
      ],
    },
    {
      name: 'visits',
      meaning: 'Each time a member scanned their card on entering the store.',
      columns: [
        { name: 'visit_id', type: 'integer', primaryKey: true, meaning: 'Visit number.' },
        { name: 'member_id', type: 'integer', references: 'members.member_id', meaning: 'The member who visited.' },
        { name: 'visit_date', type: 'date', meaning: 'Day of the visit.' },
      ],
    },
    {
      name: 'purchases',
      meaning: 'Visits that ended in a purchase; at most one purchase per visit.',
      columns: [
        { name: 'visit_id', type: 'integer', primaryKey: true, references: 'visits.visit_id', meaning: 'The visit during which the member paid.' },
        { name: 'charged_amount', type: 'integer', meaning: 'Amount charged at the till, in whole rupees.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Anjali bought on 4 of 5 visits (exactly 80%, Diamond), Bruno on 2 of 3 (66.7%, Gold), Chen on 1 of 4 (25%, Silver) and Dina never visited (Bronze).',
      rows: {
        members: [
          [1, 'Anjali Rao'],
          [2, 'Bruno Silva'],
          [3, 'Chen Wei'],
          [4, 'Dina Haddad'],
        ],
        visits: [
          [1001, 1, '2025-03-02'],
          [1002, 1, '2025-03-09'],
          [1003, 1, '2025-03-16'],
          [1004, 1, '2025-03-23'],
          [1005, 1, '2025-03-30'],
          [1006, 2, '2025-03-04'],
          [1007, 2, '2025-03-18'],
          [1008, 2, '2025-04-01'],
          [1009, 3, '2025-03-05'],
          [1010, 3, '2025-03-12'],
          [1011, 3, '2025-03-19'],
          [1012, 3, '2025-03-26'],
        ],
        purchases: [
          [1001, 1450],
          [1002, 320],
          [1003, 780],
          [1005, 2200],
          [1006, 610],
          [1008, 95],
          [1011, 4300],
        ],
      },
    },
    {
      id: 'thresholds',
      name: 'Exactly 50%, visits without buying, one perfect visit',
      why: 'Elif buys on 1 of 2 visits (exactly 50%, Gold, not Silver); Farid visits 3 times and never buys (0%, Silver, not Bronze); Greta buys on her only visit (Diamond); Hugo never came (Bronze).',
      rows: {
        members: [
          [11, 'Elif Kaya'],
          [12, 'Farid Azizi'],
          [13, 'Greta Lund'],
          [14, 'Hugo Brandt'],
        ],
        visits: [
          [2001, 11, '2025-05-03'],
          [2002, 11, '2025-05-10'],
          [2003, 12, '2025-05-04'],
          [2004, 12, '2025-05-11'],
          [2005, 12, '2025-05-18'],
          [2006, 13, '2025-05-06'],
        ],
        purchases: [
          [2002, 540],
          [2006, 1250],
        ],
      },
    },
    {
      id: 'no-members',
      name: 'No members yet',
      why: 'The scheme has no members, visits or purchases yet, so there is nobody to categorise and the answer is empty.',
      rows: { members: [], visits: [], purchases: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['member_id', 'name', 'category'],
      rows: [[2, 'Bruno Silva', 'Gold'], [3, 'Chen Wei', 'Silver'], [4, 'Dina Haddad', 'Bronze'], [1, 'Anjali Rao', 'Diamond']],
    },
    thresholds: {
      columns: ['member_id', 'name', 'category'],
      rows: [[13, 'Greta Lund', 'Diamond'], [12, 'Farid Azizi', 'Silver'], [11, 'Elif Kaya', 'Gold'], [14, 'Hugo Brandt', 'Bronze']],
    },
    'no-members': {
      columns: ['member_id', 'name', 'category'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each member’s card number.',
      why: 'The answer has one row per member, identified by member_id.',
      how: 'Taken from members, so Dina (number 4), who never visited, still has her number in the result.',
      alternatives: 'v.member_id would be NULL for members with no visits, so it must come from m.',
      tradeoff: 'Taking the key from the preserved table is the only safe choice after a LEFT JOIN.',
      when: 'Per-member reports where some members have no activity.',
    },
    {
      line: 2,
      what: 'Returns the member’s name next to the number.',
      why: 'The output asks for member_id, name and category together.',
      how: 'Anjali Rao, Bruno Silva, Chen Wei and Dina Haddad in the sample.',
      alternatives: 'Grouping by member_id alone would allow m.name in PostgreSQL, since member_id is the key.',
      tradeoff: 'Listing name in the GROUP BY too is portable and lets the trace draw the query.',
      when: 'Showing descriptive columns next to the key in a grouped report.',
    },
    {
      line: 3,
      what: 'Opens a CASE that picks one tier label per member.',
      why: 'The category is a label chosen from the member’s visit and purchase counts.',
      how: 'The branches below are tested top to bottom and the first true one wins.',
      alternatives: 'A lookup table of tier boundaries joined on a range would also work, but is heavier.',
      tradeoff: 'A CASE keeps four fixed rules visible in one place.',
      when: 'Turning a number into a small set of named bands.',
    },
    {
      line: 4,
      what: 'Labels members with no visits at all as Bronze.',
      why: 'The no-visit rule must come first, both because it is its own tier and because the rate would divide by zero.',
      how: 'Dina has one LEFT JOIN row with v.visit_id NULL, so count(v.visit_id) is 0 and she is Bronze.',
      alternatives: 'count(*) = 0 never fires here, because the LEFT JOIN always leaves one row per member.',
      tradeoff: 'Counting a column from visits is the precise test for “never visited”.',
      when: 'Any per-member rule that needs to spot members with no matching rows.',
    },
    {
      line: 5,
      what: 'Labels members who bought on at least 80% of their visits as Diamond.',
      why: 'The conversion rate is 100 times purchases divided by visits; 100.0 keeps the division in numeric.',
      how: 'Anjali: 100.0 * 4 / 5 = 80.0, which meets >= 80, so she is Diamond.',
      alternatives: '100 * count(p.visit_id) >= 80 * count(v.visit_id) compares without dividing at all.',
      tradeoff: 'Writing the rate as stated reads like the rule; the cross-multiplied form avoids decimals.',
      when: 'Comparing a percentage of two counts against a threshold.',
    },
    {
      line: 6,
      what: 'Labels the remaining members with a rate of at least 50% as Gold.',
      why: 'Diamond members were already caught above, so this branch means 50 up to but not including 80.',
      how: 'Bruno: 100.0 * 2 / 3 = 66.7, so Gold. Elif in the edge case is exactly 50.0 and is Gold too.',
      alternatives: 'Writing both bounds, >= 50 and < 80, is explicit but repeats the previous branch.',
      tradeoff: 'Relying on the CASE order is shorter; both bounds survive reordering the branches.',
      when: 'Banded labels with ordered thresholds.',
    },
    {
      line: 7,
      what: 'Labels everyone left, members who visited but bought on under half their visits, as Silver.',
      why: 'Members without visits were caught by the Bronze branch, so only low converters reach here.',
      how: 'Chen: 100.0 * 1 / 4 = 25, so Silver. Farid in the edge case visited three times and bought nothing: Silver.',
      alternatives: 'An explicit when … < 50 then Silver would leave a NULL if a case were ever missed.',
      tradeoff: 'ELSE guarantees every member gets a label.',
      when: 'The last band of a CASE that must cover every row.',
    },
    {
      line: 8,
      what: 'Closes the CASE and names the result column category.',
      why: 'The output column must be called category.',
      how: 'Each of the four sample members ends up with exactly one of the four labels.',
      alternatives: 'Without the alias PostgreSQL would name the column case, which fails the expected header.',
      tradeoff: 'Always alias computed columns so the output reads clearly.',
      when: 'Every computed column in a final report.',
    },
    {
      line: 9,
      what: 'Reads every loyalty member, calling the table m.',
      why: 'Every member must appear in the answer, even one who never visited.',
      how: 'Four members in the sample, one with no visits.',
      alternatives: 'Starting from visits would lose Dina, the Bronze member.',
      tradeoff: 'Start from the table that defines who must be in the answer.',
      when: 'Reports that cover a whole population, active or not.',
    },
    {
      line: 10,
      what: 'Attaches every visit to its member, keeping members with none.',
      why: 'A LEFT JOIN gives Dina one row with NULL visit columns instead of dropping her.',
      how: 'Anjali gets five rows, Bruno three, Chen four and Dina one row of NULLs: 13 rows in all.',
      alternatives: 'An inner join would drop Dina, and the Bronze tier would never appear.',
      tradeoff: 'The NULL row is harmless because count(v.visit_id) ignores it.',
      when: 'Counting activity per person when some people have no activity.',
    },
    {
      line: 11,
      what: 'Attaches the purchase made on each visit, keeping visits without one.',
      why: 'A visit with no purchase must still count as a visit, so this join must also be LEFT.',
      how: 'Visit 1004 has no purchase, so p.visit_id is NULL on that row and Anjali’s purchase count is 4, not 5.',
      alternatives: 'An inner join here would drop visits without purchases and push every rate to 100%.',
      tradeoff: 'Two LEFT JOINs in a chain keep both members without visits and visits without purchases.',
      when: 'A chain of optional relationships: member → visit → purchase.',
    },
    {
      line: 12,
      what: 'Makes one group per member and ends the statement.',
      why: 'Visits and purchases are counted per member.',
      how: 'Anjali’s five joined rows form one group with 5 visits and 4 purchases.',
      alternatives: 'group by m.member_id alone is valid PostgreSQL because member_id is the key, but the trace cannot draw it.',
      tradeoff: 'Listing name as well costs nothing, since it is fixed per member.',
      when: 'Per-member aggregates after a join.',
    },
  ],
  alternatives: [
    {
      name: 'Correlated counts per member',
      sql: `select m.member_id,
       m.name,
       case
         when (select count(*) from visits v where v.member_id = m.member_id) = 0 then 'Bronze'
         when 100.0 * (select count(*) from visits v join purchases p on p.visit_id = v.visit_id where v.member_id = m.member_id)
              / (select count(*) from visits v where v.member_id = m.member_id) >= 80 then 'Diamond'
         when 100.0 * (select count(*) from visits v join purchases p on p.visit_id = v.visit_id where v.member_id = m.member_id)
              / (select count(*) from visits v where v.member_id = m.member_id) >= 50 then 'Gold'
         else 'Silver'
       end as category
from members m;`,
      verdict: 'equivalent',
      explanation: 'Each count is computed by its own subquery per member, so no outer join or GROUP BY is needed; the Bronze branch runs first and prevents division by zero.',
      readability: 'Each count is spelled out, but the same subqueries repeat three times.',
      performance: 'Several subqueries per member; fine for small tables, slower than one grouped pass.',
      prefer: 'The reference: one pass, each count written once.',
    },
    {
      name: 'Inner join to visits',
      sql: `select m.member_id,
       m.name,
       case
         when count(v.visit_id) = 0 then 'Bronze'
         when 100.0 * count(p.visit_id) / count(v.visit_id) >= 80 then 'Diamond'
         when 100.0 * count(p.visit_id) / count(v.visit_id) >= 50 then 'Gold'
         else 'Silver'
       end as category
from members m
join visits v on v.member_id = m.member_id
left join purchases p on p.visit_id = v.visit_id
group by m.member_id, m.name;`,
      verdict: 'differs',
      differsOn: ['sample', 'thresholds'],
      explanation: 'Members who never visited have no visit row and disappear, so no one is ever labelled Bronze.',
      readability: 'Looks almost identical, which is what makes the bug easy to miss.',
      performance: 'Slightly cheaper, and wrong.',
      prefer: 'The reference: every member must appear.',
    },
  ],
  debugging: [
    {
      name: 'Integer division of the two counts',
      sql: `select m.member_id,
       m.name,
       case
         when count(v.visit_id) = 0 then 'Bronze'
         when count(p.visit_id) / count(v.visit_id) >= 0.8 then 'Diamond'
         when count(p.visit_id) / count(v.visit_id) >= 0.5 then 'Gold'
         else 'Silver'
       end as category
from members m
left join visits v on v.member_id = m.member_id
left join purchases p on p.visit_id = v.visit_id
group by m.member_id, m.name;`,
      errorPattern: null,
      differsOn: ['sample', 'thresholds'],
      what: 'No error, but Anjali (4 of 5) and Bruno (2 of 3) are labelled Silver.',
      where: '`count(p.visit_id) / count(v.visit_id)` divides two bigints.',
      why: 'PostgreSQL integer division drops the fraction: 4 / 5 is 0, so only members who bought on every visit reach Diamond.',
      diagnose: 'Select the ratio as a column and notice it is only ever 0 or 1.',
      fix: 'Multiply by 100.0 first, or cast one count to numeric.',
      prevent: 'Never divide two counts in PostgreSQL without making one side numeric.',
    },
    {
      name: 'count(*) cannot see a missing visit',
      sql: `select m.member_id,
       m.name,
       case
         when count(*) = 0 then 'Bronze'
         when 100.0 * count(p.visit_id) / count(*) >= 80 then 'Diamond'
         when 100.0 * count(p.visit_id) / count(*) >= 50 then 'Gold'
         else 'Silver'
       end as category
from members m
left join visits v on v.member_id = m.member_id
left join purchases p on p.visit_id = v.visit_id
group by m.member_id, m.name;`,
      errorPattern: null,
      differsOn: ['sample', 'thresholds'],
      what: 'No error, but members who never visited come out Silver instead of Bronze.',
      where: '`count(*) = 0` in the first branch.',
      why: 'The LEFT JOIN leaves one all-NULL row for a member without visits, and count(*) counts that row as 1.',
      diagnose: 'Look at a member with no visits: count(*) is 1 while count(v.visit_id) is 0.',
      fix: 'Count a column from the optional table, count(v.visit_id).',
      prevent: 'After a LEFT JOIN, count a column of the right-hand table, never *.',
    },
    {
      name: 'MySQL IF() for the tier',
      sql: `select m.member_id,
       m.name,
       if(count(v.visit_id) = 0, 'Bronze', 'Other') as category
from members m
left join visits v on v.member_id = m.member_id
group by m.member_id, m.name;`,
      errorPattern: 'function if\\(boolean, unknown, unknown\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(…)`: there is no IF function in PostgreSQL.',
      why: 'IF() is a MySQL function; PostgreSQL only has the standard CASE expression.',
      diagnose: 'A “function if(…) does not exist” error.',
      fix: 'Rewrite it as case when … then … else … end.',
      prevent: 'Use CASE for conditional values; it works in every SQL database.',
    },
  ],
  experiments: [
    {
      name: 'Dina finally visits, but buys nothing',
      hypothesis: 'One visit without a purchase moves Dina from Bronze to Silver.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into visits (visit_id, member_id, visit_date) values (1013, 4, '2025-04-02')"],
      changesResult: true,
      why: 'Dina now has 1 visit and 0 purchases: a rate of 0, which is below 50.',
      conclusion: 'Bronze means “never visited”, not “never bought”; a single empty visit is enough to leave it.',
    },
    {
      name: 'Cross-multiply instead of dividing',
      hypothesis: 'Comparing 100 * purchases with 80 * visits gives the same tiers as dividing.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select m.member_id,
       m.name,
       case
         when count(v.visit_id) = 0 then 'Bronze'
         when 100 * count(p.visit_id) >= 80 * count(v.visit_id) then 'Diamond'
         when 100 * count(p.visit_id) >= 50 * count(v.visit_id) then 'Gold'
         else 'Silver'
       end as category
from members m
left join visits v on v.member_id = m.member_id
left join purchases p on p.visit_id = v.visit_id
group by m.member_id, m.name;`,
      changesResult: false,
      why: 'Visits are positive once Bronze is ruled out, so multiplying both sides by the visit count keeps every comparison the same.',
      conclusion: 'Cross-multiplying avoids decimals and division entirely, and is safe once zero visits are handled first.',
    },
  ],
  teaching: {
    scenario: 'A garden centre rewards loyalty-card holders by tier. Marketing wants every member’s tier based on how often their visits turn into purchases.',
    statement: 'For each member, the conversion rate is 100 × (visits with a purchase) / (visits). Members who never visited are Bronze; otherwise a rate of 80 or more is Diamond, at least 50 but under 80 is Gold, and under 50 is Silver. Return member_id, name and category in any order.',
    objective: 'Chain two LEFT JOINs, count the right columns, and turn a numeric rate into a label with CASE.',
    assumptions: ['Each visit has at most one purchase (purchases.visit_id is the key).', 'Tier boundaries are inclusive at the bottom: exactly 80 is Diamond and exactly 50 is Gold.'],
    intuition: 'For each member, count visits and count visits that ended in a purchase; no visits means Bronze, otherwise compare the percentage with 80 and 50.',
    construction: ['Start from members.', 'LEFT JOIN visits, then LEFT JOIN purchases.', 'Group per member.', 'CASE: zero visits → Bronze, then Diamond, Gold, Silver by rate.'],
    processing: 'FROM members → LEFT JOIN visits → LEFT JOIN purchases → GROUP BY member → COUNT(v.visit_id), COUNT(p.visit_id) → CASE → SELECT.',
    complexity: 'Two joins and one grouping pass: about O(m + v + p) with hash joins.',
    mistakes: ['An inner join that loses members who never visited.', 'Integer division of the two counts.', 'count(*) instead of count(v.visit_id), which turns Bronze into Silver.'],
    hints: ['What row does a member with no visits get after a LEFT JOIN?', 'What does count(*) count on that row?', 'What is 4 / 5 in PostgreSQL integer arithmetic?'],
    edgeCases: ['Never visited: Bronze.', 'Visited but never bought: Silver, not Bronze.', 'Exactly 80%: Diamond. Exactly 50%: Gold.', 'No members: empty.'],
    postgresNotes: ['PostgreSQL integer / integer truncates (4 / 5 = 0); MySQL returns a decimal. Multiply by 100.0 or cast before dividing.', 'MySQL’s IF(cond, a, b) does not exist in PostgreSQL; use CASE.'],
    practice: 'Also return each member’s total charged_amount, showing 0 for members who never bought anything.',
  },
};
