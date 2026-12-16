/**
 * The fourteen curriculum areas of the SQL brief (§3), mapped onto what exists.
 *
 * Each area states its objectives, prerequisites, key terms, common mistakes and the evidence
 * that shows competency. `lessons` lists the guided lessons in `sql-curriculum.ts` that teach it;
 * the problems filed under it come from each problem definition's own `area`, so this file
 * cannot claim a problem that does not exist. `sql-areas.test.ts` checks every lesson id.
 *
 * An area with no lesson says so in `gap`. Nothing here is reviewed yet: like the lessons, this
 * map waits for the educational review recorded as pending in the ledger.
 */
export interface SqlArea {
  readonly n: number;
  readonly title: string;
  readonly objectives: ReadonlyArray<string>;
  /** Area numbers a learner should have met first. */
  readonly prerequisites: ReadonlyArray<number>;
  readonly terms: ReadonlyArray<string>;
  readonly mistakes: ReadonlyArray<string>;
  /** What a learner can show to demonstrate the area: observable, checkable by the engine. */
  readonly competency: string;
  /** Guided lesson ids from `sql-curriculum.ts`. */
  readonly lessons: ReadonlyArray<string>;
  /** What is missing for this area, stated plainly; null when lessons and problems both exist. */
  readonly gap: string | null;
}

export const SQL_AREAS: ReadonlyArray<SqlArea> = [
  {
    n: 1,
    title: 'Databases and relational fundamentals',
    objectives: ['Say what a relational database stores and why data is split into tables.', 'Tell a database, a schema and a table apart.'],
    prerequisites: [],
    terms: ['database', 'relation (table)', 'schema', 'query', 'result set'],
    mistakes: ['Treating a table like a spreadsheet whose row order means something.', 'Expecting a query to change the data it reads.'],
    competency: 'Explains, for one problem’s schema, which facts live in which table and why.',
    lessons: ['sql-00a-relational'],
    gap: 'No bank problem is filed here: the checklist has no problem that is only about what a database is. Every problem’s “Problem and data” tab shows its schema and relationships.',
  },
  {
    n: 2,
    title: 'Tables, rows, columns, schemas and data types',
    objectives: ['Read a table definition: columns, types, keys and NULL rules.', 'Predict how a type changes a result (integer division, exact numeric, text comparison).'],
    prerequisites: [1],
    terms: ['row', 'column', 'data type', 'primary key', 'foreign key', 'NOT NULL'],
    mistakes: ['Dividing two integers and expecting a fraction.', 'Comparing text without noticing it is case-sensitive.', 'Assuming a name is unique when only the id is.'],
    competency: 'Reads a schema and names the key, the nullable columns and the type of each output column before running a query.',
    lessons: ['sql-00b-types'],
    gap: 'No bank problem is filed here; types are practised inside problems (search-quality and project-experience: integer division; odd-non-boring: exact text; top-travellers: keys versus names).',
  },
  {
    n: 3,
    title: 'Creating databases and tables',
    objectives: ['Write CREATE TABLE with types, a primary key and a foreign key.', 'Explain what a constraint refuses and why that protects the data.'],
    prerequisites: [2],
    terms: ['CREATE TABLE', 'constraint', 'PRIMARY KEY', 'REFERENCES', 'DEFAULT'],
    mistakes: ['Leaving out the primary key.', 'Using text for numbers or dates.'],
    competency: 'Creates a table in a writable copy and shows a constraint refusing a bad row.',
    lessons: ['sql-00c-create'],
    gap: 'No bank problem is filed here: the checklist’s first-release problems all read or change existing tables. The lesson creates a table in the writable workspace.',
  },
  {
    n: 4,
    title: 'INSERT, UPDATE and DELETE',
    objectives: ['Add, change and remove rows, and check the number of rows affected.', 'Use WHERE to limit a change, and preview it with SELECT first.'],
    prerequisites: [3, 6],
    terms: ['INSERT', 'UPDATE', 'DELETE', 'affected rows', 'RETURNING'],
    mistakes: ['UPDATE or DELETE without WHERE.', 'Checking the change by eye instead of by the affected-row count.'],
    competency: 'Makes a change in the practice database, states the affected-row count before running it, and resets.',
    lessons: ['sql-08-insert', 'sql-09-update-delete'],
    gap: null,
  },
  {
    n: 5,
    title: 'SELECT and choosing columns',
    objectives: ['Return chosen columns and computed expressions with aliases.'],
    prerequisites: [2],
    terms: ['SELECT', 'column list', 'alias (AS)', 'expression'],
    mistakes: ['SELECT * where specific columns are asked for.', 'Double quotes around a text value.'],
    competency: 'Returns exactly the columns a question asks for, in its order and with its names.',
    lessons: ['sql-01-select'],
    gap: 'No bank problem is filed here: every checklist problem also filters, groups or joins, so each is filed under the area it mainly practises.',
  },
  {
    n: 6,
    title: 'WHERE and filtering',
    objectives: ['Keep the rows a condition makes TRUE.', 'Combine conditions with AND and OR, with brackets where needed.'],
    prerequisites: [5],
    terms: ['WHERE', 'predicate', 'AND', 'OR', 'NOT'],
    mistakes: ['Mixing AND and OR without brackets.', 'Using `>` where the question says “at least”.'],
    competency: 'Writes a filter that passes every dataset of a problem, including the boundary case.',
    lessons: ['sql-02-where'],
    gap: null,
  },
  {
    n: 7,
    title: 'Comparison, logical and NULL operators',
    objectives: ['Use BETWEEN, IN, LIKE, <> and IS NULL correctly.', 'Predict what three-valued logic does with NULL.'],
    prerequisites: [6],
    terms: ['BETWEEN', 'IN', 'LIKE', 'IS NULL', 'UNKNOWN', 'COALESCE'],
    mistakes: ['`= NULL` instead of `IS NULL`.', 'Expecting `<>` to keep NULL rows.', 'NOT IN over a list that contains NULL.'],
    competency: 'Explains why a NULL row is kept or dropped by a given WHERE, and matches the engine.',
    lessons: ['sql-02-where'],
    gap: null,
  },
  {
    n: 8,
    title: 'ORDER BY and LIMIT',
    objectives: ['Sort by one or more keys in either direction.', 'Take the first rows after sorting, and handle ties.'],
    prerequisites: [5],
    terms: ['ORDER BY', 'ASC / DESC', 'tie-breaker', 'LIMIT', 'NULLS FIRST / LAST'],
    mistakes: ['LIMIT without ORDER BY.', 'No tie-breaker, so equal rows come back in any order.'],
    competency: 'Produces a fully determined order, and says which rows LIMIT keeps on ties.',
    lessons: ['sql-03-order-limit'],
    gap: null,
  },
  {
    n: 9,
    title: 'Aggregate functions',
    objectives: ['Use COUNT, SUM, AVG, MIN and MAX and know what each does with NULL.', 'Tell COUNT(*), COUNT(column) and COUNT(DISTINCT column) apart.'],
    prerequisites: [6],
    terms: ['aggregate', 'COUNT', 'SUM', 'AVG', 'DISTINCT inside an aggregate'],
    mistakes: ['COUNT(*) where duplicates or padded rows must not count.', 'Expecting SUM over no rows to be 0.'],
    competency: 'Predicts each aggregate on a dataset with NULLs and duplicates, then confirms it in the playground.',
    lessons: ['sql-04-group'],
    gap: null,
  },
  {
    n: 10,
    title: 'GROUP BY and HAVING',
    objectives: ['Form groups by a key and compute one row per group.', 'Filter groups with HAVING and rows with WHERE.'],
    prerequisites: [9],
    terms: ['GROUP BY', 'group key', 'HAVING', 'functional dependency'],
    mistakes: ['A selected column that is neither grouped nor aggregated.', 'An aggregate in WHERE.', 'Grouping by a label that is not unique.'],
    competency: 'Reads the GROUP BY step of the trace and says why each group was kept or removed.',
    lessons: ['sql-04-group'],
    gap: null,
  },
  {
    n: 11,
    title: 'INNER, LEFT, RIGHT and other joins',
    objectives: ['Join two tables on a condition and predict the row count.', 'Keep unmatched rows with an outer join, and filter after it without losing them.'],
    prerequisites: [6, 7],
    terms: ['JOIN … ON', 'INNER JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'FULL JOIN', 'CROSS JOIN', 'anti-join', 'self-join'],
    mistakes: ['Undoing a LEFT JOIN with a WHERE on the right-hand table.', 'Putting a filter in ON when it belongs in WHERE, or the reverse.'],
    competency: 'Predicts the candidate pairs and padded rows of a join, then checks them against the join step of the trace.',
    lessons: ['sql-06-join'],
    gap: null,
  },
  {
    n: 12,
    title: 'Joins across several tables',
    objectives: ['Chain joins and know which rows each one keeps.', 'Join on more than one column.'],
    prerequisites: [11],
    terms: ['join chain', 'composite key', 'CROSS JOIN grid'],
    mistakes: ['Joining on part of a composite key.', 'An inner join late in the chain that drops rows an earlier LEFT JOIN kept.'],
    competency: 'Builds a three-table query whose row count at every join step matches a prediction.',
    lessons: ['sql-07-join-fix'],
    gap: null,
  },
  {
    n: 13,
    title: 'Duplicate rows and duplicate handling',
    objectives: ['See where duplicates come from: the data, or a join that multiplies rows.', 'Remove them deliberately with DISTINCT or a correct key, not by accident.'],
    prerequisites: [10, 11],
    terms: ['duplicate row', 'row multiplication', 'DISTINCT', 'grain of a result'],
    mistakes: ['Hiding a bad join with DISTINCT.', 'Summing after a join that repeated the rows being summed.'],
    competency: 'Finds the join that multiplied rows in a wrong total and fixes the condition, not the symptom.',
    lessons: ['sql-07-join-fix'],
    gap: null,
  },
  {
    n: 14,
    title: 'Practical querying and combined problems',
    objectives: ['Combine filtering, joining, grouping and arithmetic to answer a business question.', 'Check an answer on every dataset, including the empty and boundary ones.'],
    prerequisites: [10, 11],
    terms: ['reference query', 'edge case', 'expected output', 'execution plan'],
    mistakes: ['Testing only on the sample.', 'Trusting a total that was never checked by hand.'],
    competency: 'Solves an unseen problem so it matches every dataset, and explains each line.',
    lessons: ['sql-05-plan'],
    gap: null,
  },
];
