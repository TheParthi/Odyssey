import type { SqlProblemDef } from '../model.js';

const REFERENCE = `select p.patient_id, p.patient_name, p.age, min(n.test_date) - f.test_date as recovery_time
from patients p
join covid_tests f on f.patient_id = p.patient_id
join covid_tests n on n.patient_id = p.patient_id
where f.result = 'Positive'
  and f.test_date = (select min(x.test_date) from covid_tests x where x.patient_id = p.patient_id and x.result = 'Positive')
  and n.result = 'Negative'
  and n.test_date > f.test_date
group by p.patient_id, p.patient_name, p.age, f.test_date
order by recovery_time, p.patient_name;`;

export const covidRecoveryDays: SqlProblemDef = {
  id: 'covid-recovery-days',
  title: 'Days from first positive to recovery',
  catalogueIds: ['lc3586'],
  interpreted: false,
  area: 14,
  concepts: ['the first positive test with a MIN subquery', 'the first negative after it with MIN in GROUP BY', 'date minus date gives whole days in PostgreSQL', 'a self-join of tests on the same patient', 'strictly later dates'],
  tables: [
    {
      name: 'patients',
      meaning: 'Patients registered with a community health clinic.',
      columns: [
        { name: 'patient_id', type: 'integer', primaryKey: true, meaning: 'Patient number.' },
        { name: 'patient_name', type: 'text', meaning: 'The patient’s full name.' },
        { name: 'age', type: 'integer', meaning: 'Age in years at registration.' },
      ],
    },
    {
      name: 'covid_tests',
      meaning: 'COVID-19 tests the clinic ran, with the day and the outcome.',
      columns: [
        { name: 'test_id', type: 'integer', primaryKey: true, meaning: 'Test number.' },
        { name: 'patient_id', type: 'integer', references: 'patients.patient_id', meaning: 'The patient who was tested.' },
        { name: 'test_date', type: 'date', meaning: 'Day the sample was taken.' },
        { name: 'result', type: 'text', meaning: "'Positive', 'Negative' or 'Inconclusive'." },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Nora and Tariq recover in 7 days each, so the name breaks the tie. Jamal is counted from his first positive (14 days), not his second. Sofia’s only negative came before her positive, and Lily was never tested.',
      rows: {
        patients: [
          [1, 'Nora Quinn', 34],
          [2, 'Jamal Reed', 58],
          [3, 'Sofia Marquez', 22],
          [4, 'Tariq Aziz', 45],
          [5, 'Lily Chen', 67],
        ],
        covid_tests: [
          [1, 1, '2024-01-03', 'Positive'],
          [2, 1, '2024-01-10', 'Negative'],
          [3, 2, '2024-01-05', 'Positive'],
          [4, 2, '2024-01-09', 'Inconclusive'],
          [5, 2, '2024-01-12', 'Positive'],
          [6, 2, '2024-01-19', 'Negative'],
          [7, 3, '2024-02-01', 'Negative'],
          [8, 3, '2024-02-06', 'Positive'],
          [9, 4, '2024-03-10', 'Positive'],
          [10, 4, '2024-03-17', 'Negative'],
          [11, 4, '2024-03-24', 'Negative'],
        ],
      },
    },
    {
      id: 'date-edges',
      name: 'Year, leap day and same-day edges',
      why: 'Ben’s recovery crosses New Year (7 days); Ama’s crosses 29 February 2024 (3 days). Kai’s same-day negative is not later than his positive, so his first counted negative is 3 days on. Mei never tests negative after her positive.',
      rows: {
        patients: [
          [10, 'Ben Ortiz', 29],
          [11, 'Ama Owusu', 40],
          [12, 'Kai Larsen', 51],
          [13, 'Mei Tan', 36],
        ],
        covid_tests: [
          [1, 10, '2023-12-28', 'Positive'],
          [2, 10, '2024-01-04', 'Negative'],
          [3, 11, '2024-02-27', 'Positive'],
          [4, 11, '2024-03-01', 'Negative'],
          [5, 12, '2024-04-02', 'Positive'],
          [6, 12, '2024-04-02', 'Negative'],
          [7, 12, '2024-04-05', 'Negative'],
          [8, 13, '2024-05-01', 'Negative'],
          [9, 13, '2024-05-03', 'Positive'],
          [10, 13, '2024-05-06', 'Inconclusive'],
        ],
      },
    },
    {
      id: 'no-recoveries',
      name: 'Nobody has recovered yet',
      why: 'Every patient is still positive or only inconclusive since their positive test, so nobody has recovered and the answer is empty.',
      rows: {
        patients: [
          [20, 'Ruth Abara', 72],
          [21, 'Diego Paz', 19],
        ],
        covid_tests: [
          [1, 20, '2024-06-01', 'Positive'],
          [2, 20, '2024-06-08', 'Positive'],
          [3, 21, '2024-06-03', 'Negative'],
          [4, 21, '2024-06-05', 'Positive'],
          [5, 21, '2024-06-09', 'Inconclusive'],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  expected: {
    sample: {
      columns: ['patient_id', 'patient_name', 'age', 'recovery_time'],
      rows: [[1, 'Nora Quinn', 34, 7], [4, 'Tariq Aziz', 45, 7], [2, 'Jamal Reed', 58, 14]],
    },
    'date-edges': {
      columns: ['patient_id', 'patient_name', 'age', 'recovery_time'],
      rows: [[11, 'Ama Owusu', 40, 3], [12, 'Kai Larsen', 51, 3], [10, 'Ben Ortiz', 29, 7]],
    },
    'no-recoveries': {
      columns: ['patient_id', 'patient_name', 'age', 'recovery_time'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Returns the patient’s details and the days from their first positive to their first negative after it.',
      why: 'The question reports recovery_time in days next to the patient’s id, name and age.',
      how: 'Nora’s first negative is 2024-01-10 and her positive 2024-01-03, so 10 Jan − 3 Jan = 7.',
      alternatives: "MySQL would write DATEDIFF(min(n.test_date), f.test_date); PostgreSQL subtracts dates directly.",
      tradeoff: 'Date minus date returns an integer number of days, which is exactly the unit asked for.',
      when: 'Elapsed whole days between two date columns.',
    },
    {
      line: 2,
      what: 'Reads every patient, calling the table `p`.',
      why: 'The answer lists patients, and their name and age live here.',
      how: 'Five patients in the sample, including Lily who was never tested.',
      alternatives: 'Starting from covid_tests and joining patients at the end gives the same rows.',
      tradeoff: 'Starting from the patient keeps the subquery reading “this patient’s tests”.',
      when: 'Per-person reports built from their events.',
    },
    {
      line: 3,
      what: 'Attaches the patient’s tests as `f`, the candidate for the first positive.',
      why: 'The recovery clock starts at the first positive test.',
      how: 'Jamal’s four tests are all candidates until WHERE keeps his 2024-01-05 positive.',
      alternatives: 'A correlated subquery in SELECT could fetch the first positive date without this join.',
      tradeoff: 'A join makes the start date a column that both WHERE and SELECT can use.',
      when: 'Anchoring a calculation on one chosen row per group.',
    },
    {
      line: 4,
      what: 'Attaches the patient’s tests again as `n`, the candidates for a recovering negative.',
      why: 'Negatives must be compared with the first positive of the same patient.',
      how: 'Tariq has two negatives, on 17 and 24 March; both pair with his 10 March positive.',
      alternatives: 'EXISTS could test for a later negative, but would not give its date.',
      tradeoff: 'The join produces every negative, and MIN later picks the first.',
      when: 'Pairing events of the same entity.',
    },
    {
      line: 5,
      what: 'Keeps only positive tests on the `f` side.',
      why: 'The start of the illness is a positive test, not a negative or inconclusive one.',
      how: 'Jamal’s Inconclusive test on 9 January is dropped as a start.',
      alternatives: 'Putting this test inside the join’s ON clause filters the same rows for an inner join.',
      tradeoff: 'Keeping all filters in WHERE makes them easy to read together.',
      when: 'Restricting one side of a self-join.',
    },
    {
      line: 6,
      what: 'Keeps the positive only if it is the patient’s earliest positive.',
      why: 'Recovery time is measured from the first positive test.',
      how: 'Jamal has positives on 5 and 12 January; only the 5 January one survives.',
      alternatives: 'not exists (an earlier positive) states the same rule.',
      tradeoff: 'MIN reads directly as “the first positive”.',
      when: 'Picking the first event of a kind per person.',
    },
    {
      line: 7,
      what: 'Keeps only negative tests on the `n` side.',
      why: 'Recovery is shown by a negative test.',
      how: 'Mei’s Inconclusive test after her positive does not count as recovery.',
      alternatives: "result <> 'Positive' would wrongly count Inconclusive tests.",
      tradeoff: 'Naming the exact result is safer than excluding the others.',
      when: 'Filtering to one outcome of several.',
    },
    {
      line: 8,
      what: 'Keeps only negatives taken on a later date than the first positive.',
      why: 'A negative before the illness, or on the same day, is not a recovery.',
      how: 'Sofia’s 1 February negative is before her 6 February positive, so she has no row left.',
      alternatives: '>= would count a negative from the same day as an instant recovery of 0 days.',
      tradeoff: 'Strict > follows “on a later date” literally.',
      when: 'Ordering two events of the same person in time.',
    },
    {
      line: 9,
      what: 'Makes one group per patient and first-positive date.',
      why: 'Each patient gets one answer row; the name, age and start date are listed so they can appear in SELECT.',
      how: 'Tariq’s two negative rows fall into one group with start date 10 March.',
      alternatives: 'Using min(f.test_date) in SELECT would avoid grouping by it, with the same result.',
      tradeoff: 'Grouping by the start date is honest: it is one value per patient anyway.',
      when: 'Aggregating one side of a join while keeping the other side’s single value.',
    },
    {
      line: 10,
      what: 'Sorts by recovery time, shortest first, then by name, and ends the statement.',
      why: 'The question fixes this order, and names break ties.',
      how: 'Nora Quinn and Tariq Aziz both have 7 days; N sorts before T. Jamal (14) is last.',
      alternatives: 'ORDER BY 4, 2 sorts by position.',
      tradeoff: 'The output name recovery_time says what is sorted.',
      when: 'Ranked lists with a name tie-break.',
    },
  ],
  alternatives: [
    {
      name: 'First positives in a CTE',
      sql: `with first_pos as (
  select patient_id, min(test_date) as pos_date
  from covid_tests
  where result = 'Positive'
  group by patient_id
)
select p.patient_id, p.patient_name, p.age, min(t.test_date) - fp.pos_date as recovery_time
from patients p
join first_pos fp on fp.patient_id = p.patient_id
join covid_tests t on t.patient_id = p.patient_id and t.result = 'Negative' and t.test_date > fp.pos_date
group by p.patient_id, fp.pos_date
order by recovery_time, p.patient_name;`,
      verdict: 'equivalent',
      explanation: 'Computes each patient’s first positive once, then finds the earliest negative after it.',
      readability: 'Names the first-positive step, which some readers find clearer.',
      performance: 'One grouping pass instead of a correlated subquery per row.',
      prefer: 'This on large tables; the reference when the logical trace should be drawn.',
    },
    {
      name: 'Counting same-day negatives',
      sql: `select p.patient_id, p.patient_name, p.age, min(n.test_date) - f.test_date as recovery_time
from patients p
join covid_tests f on f.patient_id = p.patient_id
join covid_tests n on n.patient_id = p.patient_id
where f.result = 'Positive'
  and f.test_date = (select min(x.test_date) from covid_tests x where x.patient_id = p.patient_id and x.result = 'Positive')
  and n.result = 'Negative'
  and n.test_date >= f.test_date
group by p.patient_id, f.test_date
order by recovery_time, p.patient_name;`,
      verdict: 'differs',
      differsOn: ['date-edges'],
      explanation: 'With >= Kai’s same-day negative counts, giving a recovery of 0 days instead of 3.',
      readability: 'One character different.',
      performance: 'The same.',
      prefer: 'The reference: the negative must come on a later date.',
    },
  ],
  debugging: [
    {
      name: 'MySQL DATEDIFF',
      sql: `select p.patient_id, p.patient_name, p.age, datediff(min(n.test_date), f.test_date) as recovery_time
from patients p
join covid_tests f on f.patient_id = p.patient_id
join covid_tests n on n.patient_id = p.patient_id
where f.result = 'Positive'
  and n.result = 'Negative'
  and n.test_date > f.test_date
group by p.patient_id, f.test_date;`,
      errorPattern: 'function datediff\\(date, date\\) does not exist',
      what: 'PostgreSQL refuses the statement.',
      where: '`datediff(min(n.test_date), f.test_date)`.',
      why: 'DATEDIFF is a MySQL function. In PostgreSQL, subtracting one date from another already gives the days.',
      diagnose: 'A “function datediff(date, date) does not exist” error.',
      fix: 'Write `min(n.test_date) - f.test_date`.',
      prevent: 'Translate MySQL date functions before running them on PostgreSQL.',
    },
    {
      name: 'Forgetting that the negative must come later',
      sql: `select p.patient_id, p.patient_name, p.age, min(n.test_date) - f.test_date as recovery_time
from patients p
join covid_tests f on f.patient_id = p.patient_id
join covid_tests n on n.patient_id = p.patient_id
where f.result = 'Positive'
  and f.test_date = (select min(x.test_date) from covid_tests x where x.patient_id = p.patient_id and x.result = 'Positive')
  and n.result = 'Negative'
group by p.patient_id, f.test_date
order by recovery_time, p.patient_name;`,
      errorPattern: null,
      differsOn: ['sample', 'date-edges', 'no-recoveries'],
      what: 'No error, but patients with a negative test before their positive appear with a negative recovery time.',
      where: 'The missing condition `n.test_date > f.test_date`.',
      why: 'MIN then picks a negative from before the illness, so the subtraction goes below zero.',
      diagnose: 'A recovery_time of 0 or less is impossible; look for those rows.',
      fix: 'Add `and n.test_date > f.test_date`.',
      prevent: 'When a question says “after”, write the time comparison explicitly.',
    },
  ],
  experiments: [
    {
      name: 'Sofia tests negative after her positive',
      hypothesis: 'A negative on 16 February adds Sofia with 10 days, between the 7-day pair and Jamal.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into covid_tests (test_id, patient_id, test_date, result) values (12, 3, '2024-02-16', 'Negative')"],
      changesResult: true,
      why: 'Sofia now has a negative later than her first positive: 16 Feb − 6 Feb = 10 days.',
      conclusion: 'Her earlier negative stays irrelevant; only negatives after the first positive count.',
    },
    {
      name: 'NOT EXISTS for the first positive',
      hypothesis: 'Saying “no earlier positive exists” picks the same start date as MIN.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE.replace(
        "and f.test_date = (select min(x.test_date) from covid_tests x where x.patient_id = p.patient_id and x.result = 'Positive')",
        "and not exists (select 1 from covid_tests x where x.patient_id = p.patient_id and x.result = 'Positive' and x.test_date < f.test_date)",
      ),
      changesResult: false,
      why: 'The positive with no earlier positive is exactly the one with the minimum date.',
      conclusion: 'MIN and NOT EXISTS are two spellings of “the first”.',
    },
  ],
  teaching: {
    scenario: 'A community health clinic wants to know how long its COVID-19 patients took to recover, measured from the day they first tested positive.',
    statement: 'A patient has recovered if they have a Negative test on a later date than their first Positive test. Report patient_id, patient_name, age and recovery_time: the days from the first Positive test to the first Negative test after it. Order by recovery_time, then patient_name.',
    objective: 'Anchor on the first positive with a MIN subquery, find the first later negative with MIN in GROUP BY, and subtract dates to get days.',
    assumptions: ['Results are exactly Positive, Negative or Inconclusive.', 'Inconclusive tests neither start nor end an illness.', 'A negative on the same day as the first positive does not count, because it is not on a later date.'],
    intuition: 'Find the day the patient first tested positive; among their negative tests after that day, take the earliest; the gap between the two days is the recovery time.',
    construction: ['Join patients to their tests twice: f for positives, n for negatives.', 'Keep f only if it is the first positive.', 'Keep n only if it is negative and later than f.', 'Group by patient and take the earliest such negative.', 'Subtract the dates and sort.'],
    processing: 'FROM patients → JOIN f → JOIN n → WHERE positive, first, negative, later → GROUP BY patient → MIN(n.test_date) − f.test_date → ORDER BY.',
    complexity: 'Each patient’s positives are paired with their negatives, so the work grows with the square of one patient’s tests, which is small.',
    mistakes: ['Using MySQL DATEDIFF in PostgreSQL.', 'Counting negatives from before the positive.', 'Measuring from the last positive instead of the first.', 'Treating Inconclusive as Negative.'],
    hints: ['What does subtracting two dates give in PostgreSQL?', 'Which positive starts the clock?', 'Which negatives are allowed to stop it?'],
    edgeCases: ['A negative before any positive.', 'A same-day negative.', 'Recovery across a year end or a leap day.', 'Ties on recovery_time, broken by name.', 'Nobody recovered: empty.'],
    postgresNotes: ['MySQL DATEDIFF(a, b) becomes a - b on two dates in PostgreSQL, giving an integer number of days.', 'Subtracting timestamps in PostgreSQL gives an interval, not a number; these columns are dates, so the result is an integer.'],
    practice: 'Also report how many positive tests each recovered patient had before their first negative.',
  },
};
