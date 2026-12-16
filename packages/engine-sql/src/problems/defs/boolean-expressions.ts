import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select e.left_operand, e.operator, e.right_operand,
       case e.operator when '>' then l.value > r.value
                       when '<' then l.value < r.value
                       else l.value = r.value end as value
from expressions e
join variables l on l.name = e.left_operand
join variables r on r.name = e.right_operand;`;

export const booleanExpressions: SqlProblemDef = {
  id: 'boolean-expressions',
  title: 'Evaluate boolean expressions',
  catalogueIds: ['lc1440'],
  interpreted: true,
  area: 12,
  concepts: ['joining the same table twice for two roles', 'simple CASE on a value', 'a comparison as a boolean value', 'operators stored as data'],
  tables: [
    {
      name: 'variables',
      meaning: 'One row per variable and its integer value.',
      columns: [
        { name: 'name', type: 'text', primaryKey: true, meaning: 'The variable’s name, such as x.' },
        { name: 'value', type: 'integer', meaning: 'Its value.' },
      ],
    },
    {
      name: 'expressions',
      meaning: 'One row per comparison to evaluate: left_operand, an operator (<, > or =) and right_operand, both naming variables.',
      columns: [
        { name: 'left_operand', type: 'text', references: 'variables.name', meaning: 'The variable on the left.' },
        { name: 'operator', type: 'text', meaning: 'One of <, > or =.' },
        { name: 'right_operand', type: 'text', references: 'variables.name', meaning: 'The variable on the right.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'x = 66 and y = 77; each of the six comparisons must be evaluated with its own operator, giving a mix of TRUE and FALSE.',
      rows: {
        variables: [
          ['x', 66],
          ['y', 77],
        ],
        expressions: [
          ['x', '>', 'y'],
          ['x', '<', 'y'],
          ['x', '=', 'y'],
          ['y', '>', 'x'],
          ['y', '<', 'x'],
          ['x', '=', 'x'],
        ],
      },
    },
    {
      id: 'equal-values',
      name: 'Two variables, one value',
      why: 'a and b are both 5, so = is TRUE while < and > are FALSE — the operator, not the names, decides.',
      rows: {
        variables: [
          ['a', 5],
          ['b', 5],
        ],
        expressions: [
          ['a', '=', 'b'],
          ['a', '<', 'b'],
          ['b', '>', 'a'],
        ],
      },
    },
    {
      id: 'nothing-to-evaluate',
      name: 'No expressions',
      why: 'Variables exist but there is no expression to evaluate: an empty result.',
      rows: { variables: [['x', 1]], expressions: [] },
    },
  ],
  orderMatters: false,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['left_operand', 'operator', 'right_operand', 'value'],
      rows: [['x', '>', 'y', false], ['x', '<', 'y', true], ['x', '=', 'y', false], ['y', '>', 'x', true], ['y', '<', 'x', false], ['x', '=', 'x', true]],
    },
    'equal-values': {
      columns: ['left_operand', 'operator', 'right_operand', 'value'],
      rows: [['a', '=', 'b', true], ['a', '<', 'b', false], ['b', '>', 'a', false]],
    },
    'nothing-to-evaluate': {
      columns: ['left_operand', 'operator', 'right_operand', 'value'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the expression as stored.',
      why: 'Each result row should show which comparison it evaluated.',
      how: 'The three columns come straight from expressions.',
      alternatives: 'Concatenate them into one text: `e.left_operand || \' \' || e.operator || \' \' || e.right_operand`.',
      tradeoff: 'Separate columns are easier to filter and compare.',
      when: 'Showing the input next to the computed answer.',
    },
    {
      line: 2,
      what: 'Starts a simple CASE on the operator; for > it compares with >.',
      why: 'The operator is data, so SQL must choose the comparison row by row.',
      how: '`case e.operator when \'>\' then …` compares e.operator with each listed value in turn. A comparison such as `l.value > r.value` is itself a boolean value: TRUE or FALSE.',
      alternatives: 'The searched form `case when e.operator = \'>\' then …` says the same thing.',
      tradeoff: 'The simple form is shorter when every branch tests the same column.',
      when: 'Choosing among a few behaviours stored as codes.',
    },
    {
      line: 3,
      what: 'For the < operator, compares the values with <.',
      why: 'The second operator the data can contain.',
      how: 'Reached only when the operator was not >.',
      alternatives: 'List the branches in any order: the operators are distinct.',
      tradeoff: 'One branch per operator keeps it readable.',
      when: 'Each stored code gets its own branch.',
    },
    {
      line: 4,
      what: 'Otherwise compares with = and names the result value.',
      why: 'The only remaining operator is =.',
      how: 'ELSE catches every other operator. With only <, > and = allowed, that is =.',
      alternatives: '`when \'=\' then l.value = r.value` with no ELSE, which would return NULL for an unknown operator.',
      tradeoff: 'An explicit = branch is safer against bad data; ELSE is shorter.',
      when: 'The last case of a closed set of codes.',
    },
    {
      line: 5,
      what: 'Reads every expression to evaluate.',
      why: 'Each one must be evaluated.',
      how: 'Six expressions in the sample.',
      alternatives: 'No other starting table makes sense.',
      tradeoff: 'Start from the rows the answer has one of.',
      when: 'Evaluating a list of instructions.',
    },
    {
      line: 6,
      what: 'Looks up the value of the left operand, under the alias l.',
      why: 'The expression stores a name; the value lives in variables.',
      how: 'Matched on the variable name.',
      alternatives: 'A scalar subquery per operand — longer and not yet taught.',
      tradeoff: 'A join per role is the standard pattern.',
      when: 'Resolving a name to its value.',
    },
    {
      line: 7,
      what: 'Looks up the right operand’s value, reading variables a second time as r.',
      why: 'The right operand is a different variable, so it needs its own copy of the table.',
      how: 'Two aliases of one table, each joined on its own column. For x > y, l is the x row and r the y row.',
      alternatives: 'There is no way to fetch two different rows of variables into one row without two joins (or subqueries).',
      tradeoff: 'Aliases named for their role (l, r) keep a double join clear.',
      when: 'Any row that refers to two rows of the same table.',
    },
  ],
  alternatives: [
    {
      name: 'Searched CASE',
      sql: `select e.left_operand, e.operator, e.right_operand,
       case when e.operator = '>' then l.value > r.value
            when e.operator = '<' then l.value < r.value
            when e.operator = '=' then l.value = r.value end as value
from expressions e
join variables l on l.name = e.left_operand
join variables r on r.name = e.right_operand;`,
      verdict: 'equivalent',
      explanation: 'The same three comparisons, each written as a full condition; an unknown operator would give NULL.',
      readability: 'Longer, more explicit.',
      performance: 'Same.',
      prefer: 'Either.',
    },
    {
      name: 'Both operands from one lookup',
      sql: `select e.left_operand, e.operator, e.right_operand,
       case e.operator when '>' then l.value > l.value
                       when '<' then l.value < l.value
                       else l.value = l.value end as value
from expressions e
join variables l on l.name = e.left_operand;`,
      verdict: 'differs',
      differsOn: ['sample'],
      explanation: 'Compares the left variable with itself, so = is always TRUE and < and > always FALSE.',
      readability: 'Shorter, and a common slip.',
      performance: 'One join fewer.',
      prefer: 'The reference.',
    },
  ],
  debugging: [
    {
      name: 'One alias for two roles',
      sql: `select e.left_operand, l.value
from expressions e
join variables l on l.name = e.left_operand
join variables l on l.name = e.right_operand;`,
      errorPattern: 'table name "l" specified more than once',
      what: 'PostgreSQL refuses the statement.',
      where: 'The second `variables l`.',
      why: 'Each copy of a table needs its own alias.',
      diagnose: 'The message names the repeated alias.',
      fix: 'Call the second copy r.',
      prevent: 'Name aliases after their role.',
    },
    {
      name: 'Comparing the names instead of the values',
      sql: `select e.left_operand, e.operator, e.right_operand,
       case e.operator when '>' then e.left_operand > e.right_operand
                       when '<' then e.left_operand < e.right_operand
                       else e.left_operand = e.right_operand end as value
from expressions e;`,
      errorPattern: null,
      differsOn: ['equal-values'],
      what: 'No error; it compares the letters. In the sample that happens to agree — x comes before y and 66 is less than 77 — which is exactly why it slips through; a = b with equal values exposes it.',
      where: 'The CASE compares e.left_operand and e.right_operand.',
      why: 'The expression row holds names; the numbers are in variables.',
      diagnose: 'Check a = b in “equal-values”: the values are equal, the names are not.',
      fix: 'Join variables twice and compare the values.',
      prevent: 'Ask which table holds the thing you compare.',
    },
  ],
  experiments: [
    {
      name: 'The looked-up values',
      hypothesis: 'After the two joins, each expression row carries both numbers.',
      caseId: 'sample',
      before: REFERENCE,
      after: `select e.left_operand, l.value as left_value, e.operator, e.right_operand, r.value as right_value
from expressions e
join variables l on l.name = e.left_operand
join variables r on r.name = e.right_operand;`,
      why: 'x > y becomes 66 > 77, and so on.',
      conclusion: 'The CASE only has to pick the operator.',
      changesResult: true,
    },
    {
      name: 'x grows',
      hypothesis: 'Setting x to 100 flips every comparison between x and y.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["update variables set value = 100 where name = 'x'"],
      why: 'x > y and y < x become TRUE; x < y and y > x become FALSE.',
      conclusion: 'The expressions are evaluated against the current values.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'A rule engine stores conditions as rows — a left variable, an operator and a right variable — and needs to evaluate them all against the current variable values.',
    statement: 'For every expression, return left_operand, operator, right_operand and value: TRUE if the comparison holds for the variables’ values, FALSE otherwise.',
    objective: 'Join the same table twice for two roles, and choose a comparison per row with a simple CASE.',
    assumptions: ['Every operand names an existing variable.', 'operator is one of <, > and =.'],
    intuition: 'Look up both numbers, then apply the operator written in the row.',
    construction: ['Join variables as l on the left operand.', 'Join variables as r on the right operand.', 'CASE on the operator to compare l.value and r.value.', 'Name the result value.'],
    processing: 'Logically: FROM expressions → JOIN variables l → JOIN variables r → SELECT the expression and CASE (one comparison per row).',
    complexity: 'Two key lookups per expression: O(n log n), or O(n) with hash joins.',
    mistakes: ['One join for both operands.', 'Comparing names instead of values.', 'Reusing an alias.'],
    hints: ['Where is the value of x?', 'How can one row get two different variables’ values?', 'What type does `66 > 77` have?'],
    edgeCases: ['Equal values.', 'A variable compared with itself.', 'No expressions: empty result.'],
    practice: 'Return only the expressions that are TRUE.',
  },
};
