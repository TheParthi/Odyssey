/**
 * Deterministic construction of the `staffing-v2` dataset.
 *
 * There is no data file to download. Every row is computed from its own id by integer
 * arithmetic, so the table is byte-identical on every machine, every browser and every run —
 * the reproducibility envelope (ADR-0012) can therefore name a dataset hash that means
 * something. `random()` appears nowhere: a random dataset would make a lesson's answer key
 * unreproducible, and an exercise whose expected answer drifts cannot be verified.
 *
 * The distributions are shaped, not uniform: salaries spread over 4,001 distinct values and
 * department sizes are deliberately uneven, because a dataset where every group has the same
 * count teaches nothing about grouping and one with 121 distinct salaries makes ORDER BY a
 * wall of ties.
 *
 * The row counts are the ones the curated manifest claims (22,685, 4,537 and 13,611). They
 * are asserted after seeding rather than assumed, because S22/A1 found two research fixtures
 * whose documented and measured counts disagreed with no recorded reason.
 *
 * `budgets` was added in seed.5 for `sql-07-join-fix`, and it exists for one reason the other
 * two tables cannot serve. `J2` step 6 of `docs/phase0/02-personas-and-journeys.md` asks the
 * learner to **fix an incorrect join condition and watch the fan-out disappear**. Over
 * `departments` and `employees` that is impossible: the fan-out there is intrinsic to the data
 * (a department really does have many employees), so no corrected predicate removes it.
 * `budgets` holds exactly three rows per department — one per quarter — so
 * `on b.dept_id = d.id` is a predicate a learner plausibly writes, it executes without error,
 * it returns 13,611 rows instead of 4,537 and a total about 3.12x too large, and adding the
 * forgotten `and b.period = '...'` removes the fan-out completely. Three rows per department
 * also keeps it cheap: 13,611 rows, measured at 263 ms of seeding in Node against the base
 * dataset's 339 ms.
 */
export const EMPLOYEE_ROWS = 22_685;
export const DEPARTMENT_ROWS = 4_537;
/** Three quarters per department. The 3:1 grain is what makes a forgotten predicate visible. */
export const BUDGET_PERIODS = ['2026-Q1', '2026-Q2', '2026-Q3'] as const;
export const BUDGET_ROWS = DEPARTMENT_ROWS * BUDGET_PERIODS.length;

/** Bumped whenever the generated data changes. Part of the dataset hash. */
export const SEED_VERSION = 'staffing-v2.seed.5';

const FIRST_NAMES = [
  'Asha','Brian','Chitra','Daniel','Esha','Farid','Gita','Hari','Ida','Jonas',
  'Kavya','Liam','Meera','Nikhil','Olga','Pranav','Quin','Rhea','Sanjay','Tara',
  'Usha','Victor','Wen','Xiomara','Yusuf','Zara',
];
const LAST_NAMES = [
  'Anand','Baptiste','Chen','Dlamini','Edwards','Ferreira','Gupta','Haddad','Iyer','Jensen',
  'Kaur','Lindqvist','Mwangi','Nakamura','Okafor','Petrov','Quintero','Rao','Silva','Tanaka',
];
const SITES = ['Chennai', 'Bengaluru', 'Pune', 'Hyderabad', 'Lisbon', 'Remote'];

function sqlArray(values: ReadonlyArray<string>): string {
  return `array[${values.map((v) => `'${v.replace(/'/g, "''")}'`).join(',')}]`;
}

/**
 * The DDL, verbatim and fixed. Types match `DatasetDescriptor` exactly so the schema the
 * learner reads in the explorer is the schema the engine holds.
 */
export const SCHEMA_SQL = `
create table departments (
  id      integer primary key,
  name    text    not null,
  site    text
);
create table employees (
  id        integer primary key,
  name      text    not null,
  salary    integer not null,
  dept_id   integer references departments(id),
  hired_on  date    not null
);
create index employees_dept_id_idx on employees (dept_id);
create table budgets (
  id       integer primary key,
  dept_id  integer not null references departments(id),
  period   text    not null,
  amount   integer not null
);
create index budgets_dept_id_idx on budgets (dept_id);
`;

export const SEED_SQL = `
insert into departments (id, name, site)
select
  g,
  'Department ' || to_char(g, 'FM0000'),
  case when g % 29 = 0 then null
       else (${sqlArray(SITES)})[(1 + (g::bigint * 7919) % ${String(SITES.length)})::int] end
from generate_series(1, ${String(DEPARTMENT_ROWS)}) as g;

insert into employees (id, name, salary, dept_id, hired_on)
select
  g,
  (${sqlArray(FIRST_NAMES)})[(1 + (g::bigint * 104729) % ${String(FIRST_NAMES.length)})::int]
    || ' ' ||
  (${sqlArray(LAST_NAMES)})[(1 + (g::bigint * 15485863) % ${String(LAST_NAMES.length)})::int],
  (28000 + ((g::bigint * 2654435761) % 4001) * 29)::int,
  case
    when g % 211 = 0 then null
    -- Department sizes are deliberately uneven. A uniform assignment makes every GROUP BY
    -- lesson return the same count for every group, which teaches nothing about grouping.
    -- 59 is prime and coprime with 7919 mod 59, so every one of these 59 departments is
    -- populated rather than a third of them landing on the same residues.
    when g % 3 = 0 then (1 + (g::bigint * 7919) % 59)::int
    -- The remaining employees spread over departments 60..4259 only, which leaves 278
    -- departments with no employees at all. That is on purpose: the lesson on grouping
    -- teaches that an empty department produces no group rather than a group of zero, and a
    -- dataset with no empty departments would leave the learner nothing to check it against.
    else (60 + (g::bigint * 7919) % 4200)::int
  end,
  date '2008-01-02' + ((g::bigint * 6151) % 6400)::int
from generate_series(1, ${String(EMPLOYEE_ROWS)}) as g;

-- Three budget rows per department, one per quarter, in department order: rows 1-3 belong to
-- department 1, rows 4-6 to department 2, and so on. Every department gets all three, so the
-- grain is exactly 3:1 and a join that forgets the period predicate returns exactly three
-- times too many rows -- a number the learner can check rather than take on trust.
--
-- The amount grows 4% a quarter from a per-department base, so the three rows of one
-- department are three DIFFERENT values. That matters: it is what makes SELECT DISTINCT
-- fail to hide the fan-out, which is the trap J2 step 5 asks the lesson to name.
insert into budgets (id, dept_id, period, amount)
select
  g,
  (1 + ((g - 1) / ${String(BUDGET_PERIODS.length)}))::int,
  (${sqlArray(BUDGET_PERIODS)})[1 + ((g - 1) % ${String(BUDGET_PERIODS.length)})]::text,
  ((120000 + ((1 + ((g - 1) / ${String(BUDGET_PERIODS.length)}))::bigint * 7919) % 880000)
     * (100 + 4 * ((g - 1) % ${String(BUDGET_PERIODS.length)})) / 100)::int
from generate_series(1, ${String(BUDGET_ROWS)}) as g;

analyze;
`;

/** What the engine counted after seeding, next to what the manifest claims. */
export interface DatasetIntegrity {
  readonly table: string;
  readonly documented: number;
  readonly counted: number;
  readonly agrees: boolean;
}

export const DOCUMENTED_COUNTS: ReadonlyArray<{ table: string; rows: number }> = [
  { table: 'employees', rows: EMPLOYEE_ROWS },
  { table: 'departments', rows: DEPARTMENT_ROWS },
  { table: 'budgets', rows: BUDGET_ROWS },
];
