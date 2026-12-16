import type { SqlProblemDef } from '../model.js';

const REFERENCE = `with scored as (
  select p.project_id, c.candidate_id,
         100 + sum(case when c.proficiency > p.importance then 10
                        when c.proficiency < p.importance then -5
                        else 0 end) as score,
         count(*) as matched_skills
  from projects p
  join candidates c on c.skill = p.skill
  group by p.project_id, c.candidate_id
), ranked as (
  select s.project_id, s.candidate_id, s.score,
         row_number() over (partition by s.project_id order by s.score desc, s.candidate_id) as rn
  from scored s
  where s.matched_skills = (select count(*) from projects q where q.project_id = s.project_id)
)
select project_id, candidate_id, score
from ranked
where rn = 1
order by project_id;`;

export const bestCandidatePerProjectScore: SqlProblemDef = {
  id: 'best-candidate-per-project-score',
  title: 'Best fully qualified candidate per project, by skill score',
  catalogueIds: ['lc3278'],
  interpreted: false,
  area: 14,
  concepts: ['join on a shared skill', 'CASE inside SUM for a score', 'relational division: every required skill present', 'ROW_NUMBER to keep the best per group', 'tie-break on the lower id'],
  tables: [
    {
      name: 'candidates',
      meaning: 'Skills claimed by applicants to an analytics consultancy, one row per applicant and skill.',
      columns: [
        { name: 'candidate_id', type: 'integer', primaryKey: true, meaning: 'The applicant.' },
        { name: 'skill', type: 'text', primaryKey: true, meaning: 'A skill the applicant has, such as SQL or Spark.' },
        { name: 'proficiency', type: 'integer', meaning: 'Self-assessed level in that skill, from 1 (beginner) to 5 (expert).' },
      ],
    },
    {
      name: 'projects',
      meaning: 'Skills each client project needs, one row per project and skill.',
      columns: [
        { name: 'project_id', type: 'integer', primaryKey: true, meaning: 'The client project.' },
        { name: 'skill', type: 'text', primaryKey: true, meaning: 'A skill the project requires.' },
        { name: 'importance', type: 'integer', meaning: 'How demanding the project is in that skill, from 1 to 5.' },
      ],
    },
  ],
  cases: [
    {
      id: 'sample',
      name: 'Sample',
      why: 'Project 201 has a partial-skill applicant (3) who would score highest if not filtered out; project 202 is won by 115; project 203 has one qualified applicant; project 204 needs a skill pair nobody has and is skipped.',
      rows: {
        candidates: [
          [1, 'SQL', 4],
          [1, 'Python', 3],
          [1, 'Tableau', 2],
          [2, 'SQL', 3],
          [2, 'Python', 5],
          [2, 'Spark', 5],
          [2, 'Statistics', 2],
          [3, 'Python', 5],
          [3, 'Spark', 4],
          [4, 'Spark', 4],
          [4, 'Statistics', 5],
          [4, 'SQL', 1],
        ],
        projects: [
          [201, 'SQL', 4],
          [201, 'Python', 3],
          [202, 'Spark', 4],
          [202, 'Statistics', 3],
          [202, 'SQL', 2],
          [203, 'Tableau', 5],
          [204, 'Spark', 5],
          [204, 'Tableau', 3],
        ],
      },
    },
    {
      id: 'score-ties',
      name: 'Equal scores and equal levels',
      why: 'On project 301 applicants 11 and 12 both score 105 and the lower id must win; applicant 13 matches every level exactly (0 points each) and has an unrelated extra skill; on project 302 applicants 13 and 14 tie at 110.',
      rows: {
        candidates: [
          [11, 'SQL', 4],
          [11, 'Statistics', 2],
          [12, 'SQL', 2],
          [12, 'Statistics', 4],
          [13, 'SQL', 3],
          [13, 'Statistics', 3],
          [13, 'Python', 5],
          [14, 'Python', 3],
        ],
        projects: [
          [301, 'SQL', 3],
          [301, 'Statistics', 3],
          [302, 'Python', 2],
        ],
      },
    },
    {
      id: 'nobody-qualified',
      name: 'Nobody has every required skill',
      why: 'Each applicant covers only one of the project’s two skills, so no project has a suitable applicant and the answer is empty.',
      rows: {
        candidates: [
          [21, 'SQL', 5],
          [22, 'Spark', 5],
        ],
        projects: [
          [401, 'SQL', 2],
          [401, 'Spark', 2],
        ],
      },
    },
  ],
  orderMatters: true,
  reference: REFERENCE,
  traceRefused: 'Window functions are outside the first-release curriculum',
  expected: {
    sample: {
      columns: ['project_id', 'candidate_id', 'score'],
      rows: [[201, 2, 105], [202, 2, 115], [203, 1, 95]],
    },
    'score-ties': {
      columns: ['project_id', 'candidate_id', 'score'],
      rows: [[301, 11, 105], [302, 13, 110]],
    },
    'nobody-qualified': {
      columns: ['project_id', 'candidate_id', 'score'],
      rows: [],
    },
  },
  notes: [
    {
      line: 1,
      what: 'Starts a named step, scored, holding one score per project and applicant.',
      why: 'Scores must be computed before the best one per project can be picked.',
      how: 'In the sample, scored will hold rows such as (201, 2, 105) and (201, 3, 110).',
      alternatives: 'A derived table in FROM would hold the same rows without a name.',
      tradeoff: 'A CTE reads top to bottom in the order the problem is solved.',
      when: 'Multi-step queries where one step feeds the next.',
    },
    {
      line: 2,
      what: 'Keeps the project and the applicant for every scored pair.',
      why: 'The score belongs to one applicant on one project.',
      how: 'Applicant 2 appears for projects 201 and 202 because they share skills with both.',
      alternatives: 'Selecting skill here would split the score per skill instead of per pair.',
      tradeoff: 'Only the pair columns are kept, so the grouping below is simple.',
      when: 'Per-pair aggregates over a many-to-many match.',
    },
    {
      line: 3,
      what: 'Starts the score at 100 and gives 10 points for each skill where the applicant beats the requirement.',
      why: 'The scoring rule rewards a level above the project’s importance.',
      how: 'Applicant 2 on project 201 has Python 5 against 3, which adds 10.',
      alternatives: 'count(*) filter (where c.proficiency > p.importance) * 10 is the same bonus.',
      tradeoff: 'One CASE handles bonus, penalty and neutral in a single sum.',
      when: 'Scores built from per-row conditions.',
    },
    {
      line: 4,
      what: 'Takes away 5 points for each skill where the applicant falls short.',
      why: 'The rule penalises a level below the project’s importance.',
      how: 'Applicant 2 on project 201 has SQL 3 against 4, which subtracts 5: 100 + 10 − 5 = 105.',
      alternatives: 'A separate count(*) filter (…) * 5 subtracted outside the sum is equivalent.',
      tradeoff: 'Keeping both rules in one CASE avoids forgetting one.',
      when: 'Point systems with bonuses and penalties.',
    },
    {
      line: 5,
      what: 'Scores an exact match as 0 and names the total score.',
      why: 'A level equal to the importance neither helps nor hurts.',
      how: 'Applicant 13 on project 301 matches both levels exactly and stays at 100.',
      alternatives: 'Leaving out ELSE would make those rows NULL, which sum ignores; else 0 states the rule openly.',
      tradeoff: 'Explicit 0 is clearer than relying on NULLs being skipped.',
      when: 'Any CASE whose result is summed.',
    },
    {
      line: 6,
      what: 'Counts how many of the project’s skills this applicant has.',
      why: 'An applicant qualifies only if they have every required skill, which is checked later against this count.',
      how: 'Applicant 3 matches only Python for project 201, so matched_skills is 1 of 2.',
      alternatives: 'A NOT EXISTS over required skills the applicant lacks would test the same rule.',
      tradeoff: 'Counting matches is cheap because the join already only keeps shared skills.',
      when: 'Relational division: “has all of these”.',
    },
    {
      line: 7,
      what: 'Reads every required skill of every project.',
      why: 'Scores are built per required skill.',
      how: 'Eight project-skill rows in the sample.',
      alternatives: 'Starting from candidates gives the same inner join.',
      tradeoff: 'Order of tables in an inner join does not change the result.',
      when: 'Matching requirements against offers.',
    },
    {
      line: 8,
      what: 'Pairs each requirement with every applicant who has that skill.',
      why: 'Only shared skills can score or count towards qualification.',
      how: 'Project 201’s SQL row pairs with applicants 1, 2 and 4; its Python row with 1, 2 and 3.',
      alternatives: 'join candidates c using (skill) is the same join and is also valid PostgreSQL.',
      tradeoff: 'Applicants’ extra skills, such as 13’s Python on project 301, simply find no partner.',
      when: 'Many-to-many matching on a shared attribute.',
    },
    {
      line: 9,
      what: 'Makes one group per project and applicant.',
      why: 'The score and the matched count are per pair.',
      how: 'Project 201 with applicant 2 forms one group of two rows.',
      alternatives: 'group by 1, 2 is shorter but less readable.',
      tradeoff: 'Grouping by both ids is the natural grain of the answer.',
      when: 'Aggregating a many-to-many join to its pairs.',
    },
    {
      line: 10,
      what: 'Ends the scored step and starts the ranked step.',
      why: 'Ranking needs the finished scores, so it is a second step.',
      how: 'ranked will read the scored rows and number them within each project.',
      alternatives: 'The window could sit in the first step, but the filter on qualification must come first.',
      tradeoff: 'Two steps keep scoring and ranking separate and easy to test.',
      when: 'Picking a top row per group after aggregating.',
    },
    {
      line: 11,
      what: 'Keeps the project, applicant and score for ranking.',
      why: 'These are the three columns the answer needs.',
      how: 'Rows like (202, 2, 115) and (202, 4, 105) are carried forward.',
      alternatives: 'select s.* would also carry matched_skills, which is not needed.',
      tradeoff: 'Listing columns keeps the output shape explicit.',
      when: 'Middle steps of a pipeline.',
    },
    {
      line: 12,
      what: 'Numbers applicants within each project from best score down, lower id first on a tie.',
      why: 'Exactly one applicant per project is wanted, and ties go to the lower candidate_id.',
      how: 'On project 301 applicants 11 and 12 both have 105; 11 gets number 1.',
      alternatives: 'rank() with the same ordering gives the same result because candidate_id makes every position unique.',
      tradeoff: 'row_number guarantees one winner even if the tie-break were ever incomplete.',
      when: 'Top-1 per group with a deterministic tie-break.',
    },
    {
      line: 13,
      what: 'Reads the scored pairs produced by the first step.',
      why: 'The ranking works on the per-pair scores from the first step.',
      how: 'All pairs from the sample’s first step, including the partial ones.',
      alternatives: 'Reading a derived table here would do the same.',
      tradeoff: 'Naming the step makes the flow easy to follow.',
      when: 'Chained CTE steps where each reads the previous one.',
    },
    {
      line: 14,
      what: 'Keeps only applicants who have every skill the project requires.',
      why: 'An applicant missing any required skill is not suitable, however high their partial score.',
      how: 'Applicant 3 matches 1 of project 201’s 2 skills and is dropped, so their 110 cannot win.',
      alternatives: 'A HAVING count(*) = (…) in the first step would filter the same pairs earlier.',
      tradeoff: 'Filtering before ranking is essential; filtering after would lose projects whose top scorer is partial.',
      when: 'Relational division before choosing a winner.',
    },
    {
      line: 16,
      what: 'Returns the project, its chosen applicant and their score.',
      why: 'These are the three columns the question asks for.',
      how: 'Project 201 returns applicant 2 with 105.',
      alternatives: 'Including rn would show 1 on every row, which adds nothing.',
      tradeoff: 'Only the requested columns are shown.',
      when: 'The final shape of a top-per-group query.',
    },
    {
      line: 17,
      what: 'Reads the ranked rows with their per-project numbers.',
      why: 'The filter on rn can only be applied after the window has been computed.',
      how: 'Every qualified pair with its number within the project.',
      alternatives: 'DISTINCT ON in PostgreSQL can keep the first row per project without numbering.',
      tradeoff: 'The window form is portable to MySQL 8 and others.',
      when: 'Filtering on a window result.',
    },
    {
      line: 18,
      what: 'Keeps only the best applicant of each project.',
      why: 'Number 1 is the highest score, lowest id on a tie.',
      how: 'Project 202 keeps applicant 2 (115) and drops applicant 4 (105).',
      alternatives: 'where rn <= 3 would give a shortlist of three per project.',
      tradeoff: 'Projects with no qualified applicant have no rows at all, so they are skipped automatically.',
      when: 'Top-N per group selections such as shortlists.',
    },
    {
      line: 19,
      what: 'Orders by project id and ends the statement.',
      why: 'The question asks for ascending project_id.',
      how: 'Rows come out for projects 201, 202 and 203.',
      alternatives: 'Ordering by score desc would list the strongest matches first.',
      tradeoff: 'One row per project makes this order fully deterministic.',
      when: 'Reports keyed by a group id.',
    },
  ],
  alternatives: [
    {
      name: 'DISTINCT ON with HAVING',
      sql: `select distinct on (p.project_id) p.project_id, c.candidate_id,
       100 + sum(case when c.proficiency > p.importance then 10
                      when c.proficiency < p.importance then -5
                      else 0 end) as score
from projects p
join candidates c on c.skill = p.skill
group by p.project_id, c.candidate_id
having count(*) = (select count(*) from projects q where q.project_id = p.project_id)
order by p.project_id, score desc, c.candidate_id;`,
      verdict: 'equivalent',
      explanation: 'HAVING keeps only fully qualified pairs; DISTINCT ON keeps the first row per project in the ORDER BY order, which is the highest score and then the lowest id.',
      readability: 'Compact, but DISTINCT ON is PostgreSQL-only and its ordering rule must be known.',
      performance: 'One grouping and one sort, with no window step.',
      prefer: 'This in PostgreSQL-only code; the window form when portability matters.',
    },
    {
      name: 'Forgetting the every-skill rule',
      sql: `with scored as (
  select p.project_id, c.candidate_id,
         100 + sum(case when c.proficiency > p.importance then 10
                        when c.proficiency < p.importance then -5
                        else 0 end) as score
  from projects p
  join candidates c on c.skill = p.skill
  group by p.project_id, c.candidate_id
), ranked as (
  select s.project_id, s.candidate_id, s.score,
         row_number() over (partition by s.project_id order by s.score desc, s.candidate_id) as rn
  from scored s
)
select project_id, candidate_id, score
from ranked
where rn = 1
order by project_id;`,
      verdict: 'differs',
      differsOn: ['sample', 'nobody-qualified'],
      explanation: 'Applicants with only some of the skills compete too: applicant 3 wins project 201 with 110, project 204 gets a partial winner, and the empty case suddenly has a result.',
      readability: 'Simpler, which is exactly why the rule is easy to forget.',
      performance: 'Slightly cheaper, with no count per project.',
      prefer: 'The reference: a suitable applicant must cover every required skill.',
    },
  ],
  debugging: [
    {
      name: 'MySQL IF() for the points',
      sql: `select p.project_id, c.candidate_id,
       100 + sum(if(c.proficiency > p.importance, 10, if(c.proficiency < p.importance, -5, 0))) as score
from projects p
join candidates c on c.skill = p.skill
group by p.project_id, c.candidate_id;`,
      errorPattern: 'function if\\(',
      what: 'PostgreSQL refuses the statement.',
      where: '`if(c.proficiency > p.importance, 10, …)`.',
      why: 'IF() is a MySQL function; PostgreSQL has no function called if and uses CASE WHEN instead.',
      diagnose: 'An error that function if(boolean, integer, integer) does not exist.',
      fix: 'Write case when … then 10 when … then -5 else 0 end.',
      prevent: 'Use CASE for conditional values; it works in every SQL database.',
    },
    {
      name: 'RANK without the id tie-break',
      sql: `with scored as (
  select p.project_id, c.candidate_id,
         100 + sum(case when c.proficiency > p.importance then 10
                        when c.proficiency < p.importance then -5
                        else 0 end) as score,
         count(*) as matched_skills
  from projects p
  join candidates c on c.skill = p.skill
  group by p.project_id, c.candidate_id
), ranked as (
  select s.project_id, s.candidate_id, s.score,
         rank() over (partition by s.project_id order by s.score desc) as rn
  from scored s
  where s.matched_skills = (select count(*) from projects q where q.project_id = s.project_id)
)
select project_id, candidate_id, score
from ranked
where rn = 1
order by project_id;`,
      errorPattern: null,
      differsOn: ['score-ties'],
      what: 'No error, but tied projects return two applicants instead of one.',
      where: '`rank() over (… order by s.score desc)` with no candidate_id.',
      why: 'RANK gives tied rows the same number, so both 105s on project 301 are number 1.',
      diagnose: 'A project appears more than once in the output.',
      fix: 'Add s.candidate_id to the window’s ORDER BY, or use row_number.',
      prevent: 'Whenever the question names a tie-break, put it into the ranking order.',
    },
  ],
  experiments: [
    {
      name: 'Applicant 3 adds SQL',
      hypothesis: 'With SQL at level 5 applicant 3 covers both of project 201’s skills and scores 120, beating applicant 2.',
      caseId: 'sample',
      before: REFERENCE,
      after: REFERENCE,
      dataChange: ["insert into candidates (candidate_id, skill, proficiency) values (3, 'SQL', 5)"],
      why: 'Both skills are now above the requirement: 100 + 10 + 10 = 120.',
      conclusion: 'Qualification, not the score, was what kept applicant 3 out.',
      changesResult: true,
    },
    {
      name: 'Show every qualified pair with its number',
      hypothesis: 'Dropping the rn = 1 filter shows the full shortlist each winner was chosen from.',
      caseId: 'score-ties',
      before: REFERENCE,
      after: `with scored as (
  select p.project_id, c.candidate_id,
         100 + sum(case when c.proficiency > p.importance then 10
                        when c.proficiency < p.importance then -5
                        else 0 end) as score,
         count(*) as matched_skills
  from projects p
  join candidates c on c.skill = p.skill
  group by p.project_id, c.candidate_id
)
select s.project_id, s.candidate_id, s.score,
       row_number() over (partition by s.project_id order by s.score desc, s.candidate_id) as rn
from scored s
where s.matched_skills = (select count(*) from projects q where q.project_id = s.project_id)
order by s.project_id, rn;`,
      why: 'Project 301 lists 11 and 12 at 105 and 13 at 100; project 302 lists 13 and 14 at 110.',
      conclusion: 'The tie-break by candidate_id decides both projects in this case.',
      changesResult: true,
    },
  ],
  teaching: {
    scenario: 'An analytics consultancy staffs client projects from its pool of applicants. Each project lists the skills it needs and how demanding each one is, and the staffing lead wants the strongest fully qualified applicant for every project.',
    statement: 'For each project, consider only applicants who have every skill the project requires. Score each one from 100: +10 for each required skill where their proficiency exceeds the importance, −5 where it falls below, 0 where equal. Return project_id, candidate_id and score of the top applicant per project (lower candidate_id on a tie), skipping projects with no suitable applicant, ordered by project_id.',
    objective: 'Combine relational division (has every skill), a CASE-based score and a top-1-per-group selection with a tie-break.',
    assumptions: [
      'Skills are matched by exact name.',
      'Skills an applicant has beyond the project’s list neither help nor hurt.',
      'A project with no applicant holding all its skills does not appear.',
    ],
    intuition: 'Join requirements to applicants on skill, so each pair of project and applicant collects its shared skills. If the pair has as many shared skills as the project needs, it qualifies; its points come from comparing levels. Then keep the best pair per project.',
    construction: ['Join projects to candidates on skill.', 'Per project and applicant, count matched skills and sum the points.', 'Keep pairs whose match count equals the project’s required count.', 'Number applicants per project by score desc, candidate_id asc, and keep number 1.'],
    processing: 'scored: FROM projects JOIN candidates → GROUP BY pair → SUM(CASE) and COUNT. ranked: WHERE fully qualified → ROW_NUMBER per project. Final: WHERE rn = 1 → ORDER BY project_id.',
    complexity: 'The join is about O(r · a) for r requirements and a applicants per skill; grouping and the window add a sort, O(n log n).',
    mistakes: ['Letting partially qualified applicants compete.', 'Ranking without the candidate_id tie-break.', 'Using MySQL IF() instead of CASE.', 'Filtering after choosing the winner instead of before.'],
    hints: ['How can you tell from a count that an applicant has all of a project’s skills?', 'What does 100 + 10 − 5 come to?', 'What decides between two applicants with the same score?'],
    edgeCases: ['Equal levels score 0.', 'Two applicants with the same score: lower id wins.', 'An applicant with extra skills is not penalised.', 'A project nobody fully covers is skipped.', 'No qualified pairs at all: empty answer.'],
    postgresNotes: ['MySQL IF(cond, a, b) becomes CASE WHEN cond THEN a ELSE b END.', 'PostgreSQL’s DISTINCT ON offers a short top-1-per-group form that MySQL does not have.'],
    practice: 'Return the top two applicants per project instead of one, still breaking ties by the lower candidate_id.',
  },
};
