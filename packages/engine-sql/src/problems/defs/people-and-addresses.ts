import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.first_name, p.last_name, a.city, a.state
from people p
left join addresses a on a.person_id = p.person_id
order by p.person_id;`;

export const peopleAndAddresses: SqlProblemDef = {
  id: 'people-and-addresses',
  title: 'Every person, with an address if there is one',
  catalogueIds: ['lc175', 'tuf79'],
  interpreted: false,
  area: 11,
  concepts: ['LEFT JOIN', 'NULL from the optional side', 'ON vs WHERE', 'table aliases'],
  tables: [
    {
      name: 'people',
      meaning: 'One row per member of a sports club.',
      columns: [
        { name: 'person_id', type: 'integer', primaryKey: true, meaning: 'Membership number.' },
        { name: 'first_name', type: 'text', meaning: 'First name.' },
        { name: 'last_name', type: 'text', meaning: 'Last name.' },
      ],
    },
    {
      name: 'addresses',
      meaning: 'Postal addresses the club has on file. A member has at most one; some have none, and an address can be left over from someone who has left.',
      columns: [
        { name: 'address_id', type: 'integer', primaryKey: true, meaning: 'Address record number.' },
        { name: 'person_id', type: 'integer', meaning: 'Whose address this is. Not a foreign key: old records stay after a member leaves.' },
        { name: 'city', type: 'text', meaning: 'City.' },
        { name: 'state', type: 'text', meaning: 'State.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Asha has no address, so her city and state must come back as NULL rather than her row disappearing. Address 30 belongs to member 9, who has left; it must not appear.',
      rows: {
        people: [
          [1, 'Asha', 'Rao'],
          [2, 'Ben', 'Das'],
          [3, 'Chitra', 'Iyer'],
        ],
        addresses: [
          [10, 2, 'Pune', 'Maharashtra'],
          [20, 3, 'Mysuru', 'Karnataka'],
          [30, 9, 'Kochi', 'Kerala'],
        ],
      },
    },
    {
      id: 'no-addresses',
      name: 'No addresses on file',
      why: 'With an empty addresses table every member is still listed, each with NULL city and state.',
      rows: {
        people: [
          [4, 'Dev', 'Nair'],
          [5, 'Ela', 'Sen'],
        ],
      },
    },
    {
      id: 'no-people',
      name: 'No members',
      why: 'Addresses alone produce no rows: the query is about people, so an empty people table means an empty answer.',
      rows: { addresses: [[40, 1, 'Agra', 'Uttar Pradesh']] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['first_name', 'last_name', 'city', 'state'],
      rows: [
        ['Asha', 'Rao', null, null],
        ['Ben', 'Das', 'Pune', 'Maharashtra'],
        ['Chitra', 'Iyer', 'Mysuru', 'Karnataka'],
      ],
    },
    'no-addresses': {
      columns: ['first_name', 'last_name', 'city', 'state'],
      rows: [
        ['Dev', 'Nair', null, null],
        ['Ela', 'Sen', null, null],
      ],
    },
    'no-people': { columns: ['first_name', 'last_name', 'city', 'state'], rows: [] },
  },
  notes: [
    {
      line: 1,
      what: 'Returns each member’s names and, from the address table, the city and state.',
      why: 'The report needs one line per member with where they live, when the club knows it.',
      how: 'The `p.` and `a.` prefixes say which table each column comes from; for a member without an address the `a.` columns are NULL.',
      alternatives: 'Wrap the city in `coalesce(a.city, \'unknown\')` if the reader should see a word instead of an empty cell.',
      tradeoff: 'NULL keeps “we do not know” distinct from a real value; a placeholder word reads better but can be mistaken for a city.',
      when: 'Any report that adds optional details to a list that must stay complete.',
    },
    {
      line: 2,
      what: 'Starts from the people table, the one whose every row must appear.',
      why: 'The question is about members; addresses only decorate them.',
      how: 'In a LEFT JOIN the table on the left keeps all its rows, matched or not.',
      alternatives: 'Start from addresses and use RIGHT JOIN people — the same result, written back to front.',
      tradeoff: 'Putting the table that must be complete first and using LEFT JOIN is the convention most readers expect.',
      when: 'Whenever one side of a join must not lose rows.',
    },
    {
      line: 3,
      what: 'Attaches each member’s address when one has the same person_id; keeps the member anyway when none does.',
      why: 'An inner join would drop Asha, who has no address, and the answer must include her.',
      how: 'For each person PostgreSQL looks for addresses with a matching person_id. No match: one row with NULLs for every address column. Address 30 matches nobody on the left, so it never appears.',
      alternatives: '`join` (inner) keeps only matched pairs; `full join` would also add address 30 with NULL names.',
      tradeoff: 'LEFT keeps every person and ignores stray addresses, which is exactly what “every person” means.',
      when: 'Optional one-to-one or one-to-many details.',
    },
    {
      line: 4,
      what: 'Lists the members in membership-number order and ends the statement.',
      why: 'A stable order makes the list easy to check; the question itself accepts any order.',
      how: 'Sorting can use person_id even though it is not in the select list.',
      alternatives: 'Sort by last name for a list people will search by name.',
      tradeoff: 'Number order is unambiguous; name order is friendlier but ties need a second key.',
      when: 'Any list a person will read or compare.',
    },
  ],
  alternatives: [
    {
      name: 'RIGHT JOIN, tables swapped',
      sql: `select p.first_name, p.last_name, a.city, a.state
from addresses a
right join people p on a.person_id = p.person_id
order by p.person_id;`,
      verdict: 'equivalent',
      explanation: 'RIGHT JOIN keeps every row of the right-hand table, here people, so the rows are the same.',
      readability: 'Harder to read: the table that must be complete is named second.',
      performance: 'The planner treats both forms the same way.',
      prefer: 'The LEFT JOIN reference.',
    },
    {
      name: 'Inner join',
      sql: `select p.first_name, p.last_name, a.city, a.state
from people p
join addresses a on a.person_id = p.person_id
order by p.person_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'no-addresses'],
      explanation: 'An inner join keeps only members with an address, so Asha — and in the second dataset everybody — disappears.',
      readability: 'Looks almost identical, which is why the mistake is common.',
      performance: 'Slightly less work, for the wrong answer.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'Unqualified join column',
      sql: `select first_name, last_name, city, state
from people p
left join addresses a on person_id = person_id;`,
      errorPattern: 'column reference "person_id" is ambiguous',
      what: 'PostgreSQL refuses the statement.',
      where: 'The ON condition: `person_id = person_id`.',
      why: 'Both tables have a person_id column, so the name alone does not say which one is meant.',
      diagnose: 'An “ambiguous” error names a column that exists in more than one joined table.',
      fix: 'Prefix each side with its table alias: `a.person_id = p.person_id`.',
      prevent: 'In a join, qualify every column, at least every column two tables share.',
    },
    {
      name: 'Filtering the optional side in WHERE',
      sql: `select p.first_name, p.last_name, a.city, a.state
from people p
left join addresses a on a.person_id = p.person_id
where a.state <> 'Kerala'
order by p.person_id;`,
      errorPattern: null,
      differsOn: ['sample', 'no-addresses'],
      what: 'No error, but members without an address vanish.',
      where: 'WHERE: `a.state <> \'Kerala\'`.',
      why: 'For an unmatched member a.state is NULL, and NULL <> \'Kerala\' is not true, so WHERE drops the row the LEFT JOIN kept.',
      diagnose: 'Compare the row count with and without the WHERE: rows with NULL address columns are the ones lost.',
      fix: 'Put conditions on the optional table into the ON clause, or allow NULL explicitly: `where a.state is null or a.state <> \'Kerala\'`.',
      prevent: 'After a LEFT JOIN, any WHERE test on the right-hand table must say what happens to NULL.',
    },
  ],
  experiments: [
    {
      name: 'Inner or left?',
      hypothesis: 'Changing LEFT JOIN to JOIN removes exactly the members with no address.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select p.first_name, p.last_name, a.city, a.state
from people p
join addresses a on a.person_id = p.person_id
order by p.person_id;`,
      why: 'Asha has no matching address, so the inner join has nothing to pair her with.',
      conclusion: 'LEFT JOIN is what keeps the list complete.',
      changesResult: true,
    },
    {
      name: 'Asha registers an address',
      hypothesis: 'Adding an address for member 1 fills in her NULLs and adds no row.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into addresses (address_id, person_id, city, state) values (50, 1, 'Nagpur', 'Maharashtra')"],
      why: 'Her row now finds a match, so the address columns are filled from it.',
      conclusion: 'The number of rows is the number of people (while each has at most one address).',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A sports club is printing its membership list and wants each member’s city and state next to their name where it has them.',
    statement: 'Return the first name, last name, city and state of every member. A member with no address on file still appears, with NULL city and state. Any order is accepted.',
    objective: 'Use LEFT JOIN to keep every row of one table while attaching optional details from another.',
    assumptions: ['Each member has at most one address.', 'An address may refer to a member who has left; such addresses are ignored.'],
    intuition: 'Start from the list that must be complete, then hang whatever details exist onto it.',
    construction: ['Select from people.', 'LEFT JOIN addresses on person_id.', 'Choose the four columns, qualified by alias.', 'Check Asha: she must be there with NULLs.'],
    processing: 'Logically: FROM people → LEFT JOIN addresses (unmatched people get NULL address columns) → SELECT four columns → ORDER BY person_id.',
    complexity: 'One join; with an index on addresses.person_id about O(n log m), otherwise a hash join over both tables.',
    mistakes: ['Using an inner join and losing members without an address.', 'Testing an address column in WHERE and losing the NULL rows again.', 'Leaving person_id unqualified in the ON condition.'],
    hints: ['Which table must keep all its rows?', 'What does a member without an address look like after the join?', 'Does address 30 belong to anybody in people?'],
    edgeCases: ['A member without an address appears with NULLs.', 'An address of a departed member is ignored.', 'No members: empty answer.'],
    practice: 'List every address whose person_id matches no member, so the club can delete stale records.',
  },
};
