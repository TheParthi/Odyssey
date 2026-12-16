# ODYSSEY — SQL STUDIO COMPLETE ENGINEERING, CURRICULUM, EXECUTION AND LEARNING SYSTEM

This is the next queued engineering task for Odyssey.

## CRITICAL EXECUTION ORDER

The DSA Studio implementation task has already been assigned and is currently in progress.

**Do not start SQL implementation concurrently with DSA.**

1. Finish the currently assigned DSA task first.
2. Complete its implementation batches, tests, coverage checks and regression validation.
3. Record the actual DSA completion status, remaining blockers and working-tree state.
4. Ensure the DSA work is stable and saved locally.
5. Immediately begin this SQL Studio task in the same repository.
6. Do not ask the owner to repeat this instruction or provide another "go ahead" between these two already-authorized sequential tasks.
7. Do not interrupt, overwrite, reset or discard DSA work to begin SQL.

If DSA has an external blocker, document it, preserve all completed work and continue with SQL only when the repository is in a safe, consistent state.

This is a sequential queue, not parallel execution.

---

# 1. PRODUCT OBJECTIVE

Build SQL Studio into a complete, professional SQL learning and execution environment.

It must teach learners how to understand relational databases, write SQL, predict query results, execute queries, inspect intermediate operations, debug errors, optimize queries and understand why one SQL approach is preferable to another.

It must not be a collection of static SQL notes, code snippets or multiple-choice questions.

The learning loop is:

LEARN → UNDERSTAND → PREDICT → WRITE → EXECUTE → VISUALIZE → DEBUG → OPTIMIZE → MASTER

The existing Odyssey SQL Studio and PGlite infrastructure must be audited and extended. Do not unnecessarily replace existing working components.

# 2. APPROVED TECHNICAL AND PRODUCT DECISIONS

Respect the existing owner-approved decisions:

- Use PGlite for actual PostgreSQL execution in the browser.
- Keep execution local to the browser.
- Initialize the database lazily.
- Do not make lessons wait for the PGlite download.
- Provide an informed opt-in for execution on slow connections.
- Explain download and startup costs honestly.
- Use actual PostgreSQL execution results.
- Use real EXPLAIN output for query-plan visualization.
- Preserve local-only learner data retention.
- Preserve the proprietary, all-rights-reserved product decision.
- Keep the first release English-only.

Do not introduce a server-side database, analytics, telemetry or synchronization.

# 3. SQL CURRICULUM — COMPLETE APPROVED FIRST-RELEASE SCOPE

Audit the existing SQL curriculum and complete its approved first-release scope.

Use the existing approximately 12-unit curriculum as the baseline.

Cover the following areas in a logical learning progression:

1. Database and relational database fundamentals.
2. Tables, rows, columns, schemas and data types.
3. Database creation and table creation.
4. INSERT, UPDATE and DELETE.
5. SELECT and column selection.
6. WHERE and filtering.
7. Comparison, logical and NULL operators.
8. ORDER BY and LIMIT.
9. Aggregate functions.
10. GROUP BY and HAVING.
11. INNER JOIN, LEFT JOIN, RIGHT JOIN and other supported join types.
12. Multi-table joins.
13. Duplicate rows and duplicate handling.
14. Practical querying and combined SQL problem solving.

Respect the approved first-release boundary: the initial SQL curriculum ends at duplicate-row handling in joins.

Do not silently expand the first release into advanced topics such as window functions, transactions, indexing and normalization. Record those as future curriculum scope unless the owner explicitly approves a change.

Every unit must have:
- Learning objectives.
- Prerequisites.
- Concepts and terminology.
- Worked examples.
- Executable SQL.
- Interactive experiments.
- Exercises.
- Assessment.
- Common mistakes.
- Competency evidence.

# 4. REAL SQL PROBLEM BANK AND SOURCE RESEARCH

Build a properly sourced SQL problem bank.

Research suitable questions from established platforms, including:

- LeetCode SQL problems.
- GeeksforGeeks SQL exercises.
- TakeUForward where relevant.
- SQLZoo.
- HackerRank SQL.
- Other reputable educational platforms.

For each problem, record:
- Canonical problem ID.
- Original title.
- Source platform.
- Original problem URL.
- Difficulty.
- Topic and subtopic.
- Prerequisites.
- Database schema.
- Table definitions.
- Sample input data.
- Expected output.
- Constraints and assumptions.
- Concepts tested.
- Related problems.

Use original source links and permitted public metadata.

Do not reproduce copyrighted problem descriptions, editorials or answer explanations wholesale. Write original educational descriptions and explanations. If a source's full statement cannot legally be redistributed, provide a concise original summary and link to the original.

Do not invent source URLs, constraints, expected outputs or problem metadata.

Remove duplicate problem records through canonical mapping while retaining all source references.

Build a coverage report showing:
- Problems discovered.
- Source-verified problems.
- Canonical unique problems.
- Duplicate mappings.
- Problems with complete schemas and sample data.
- Problems with working SQL execution.
- Problems with verified expected outputs.
- Problems with complete explanations.
- Remaining incomplete items.

Do not invent a target problem count. Establish it from the actual research and documented first-release scope.

# 5. EVERY SQL PROBLEM MUST HAVE A COMPLETE WORKFLOW

Every problem must provide:

1. Problem description.
2. Business or practical scenario.
3. Learning objective.
4. Database schema.
5. Table relationships.
6. Column names and data types.
7. Sample records.
8. Input assumptions.
9. Expected output.
10. Concept explanation.
11. Initial intuition.
12. SQL query construction.
13. Line-by-line SQL explanation.
14. Actual query execution.
15. Result visualization.
16. Intermediate operation explanation.
17. Alternative query approaches.
18. Comparison of approaches.
19. Performance and complexity considerations where meaningful.
20. Common mistakes.
21. Progressive hints.
22. Independent practice.
23. Edge cases.
24. Assessment and progress tracking.

Never present an empty or placeholder explanation as a completed problem.

# 6. MANDATORY LINE-BY-LINE CODE EXPLANATION STANDARD

This is a GLOBAL Odyssey requirement, not only an SQL requirement.

Apply it to SQL, DSA, Programming, LLD, System Design and Engineering Practice wherever code, queries, configuration or executable examples are taught.

Every meaningful line of code must have an understandable explanation.

For SQL, for example:

```sql
SELECT department, COUNT(*) AS employee_count
FROM employees
WHERE salary > 30000
GROUP BY department
HAVING COUNT(*) > 2
ORDER BY employee_count DESC;
```

Explain every meaningful line and clause:

- SELECT: What columns or expressions are returned? Why are these selected?
- COUNT(*): What does it count? How does it differ from COUNT(column)?
- AS: Why is an alias useful?
- FROM: Which relation is the query operating on?
- WHERE: Which rows are removed before grouping?
- GROUP BY: How are rows divided into groups?
- HAVING: Why is this filter applied after aggregation instead of using WHERE?
- ORDER BY: What is being sorted and why?
- DESC: What changes if ASC is used?
- Semicolon: What does it signify in the SQL execution context?

Also explain how the clauses interact and how the database logically processes the query.

Do not merely paraphrase the SQL syntax.

For every code example, provide the following learning information:

A. WHAT
What does this line or expression do?

B. WHY
Why is this line necessary in this solution?

C. HOW
How does it affect the execution, data, result or state?

D. ALTERNATIVES
What other valid approaches could solve the same requirement?

E. TRADE-OFF
Why is the selected approach preferable here? What are its limitations?

F. WHEN TO USE
When should a developer use this approach in a real project?

For complex examples, explain the relationships between lines, not just individual syntax.

For DSA, explain variable declarations, conditions, loops, function calls, data structure operations and important expressions line by line.

For programming, explain statements, control flow, types, functions and side effects.

For configuration and engineering examples, explain important settings and their consequences.

Provide a collapsible or otherwise accessible line-by-line explanation experience, but do not make explanations inaccessible or hidden by default in a way that prevents learning.

Never use meaningless comments such as "this line executes the query." Explain the actual reasoning.

# 7. REAL SQL EXECUTION PLAYGROUND

Every SQL problem must have a working SQL playground powered by the actual approved execution engine.

Learners must be able to:

- View the schema.
- Inspect tables.
- Inspect columns and data types.
- View sample rows.
- Write SQL.
- Edit the supplied query.
- Run the query.
- Reset the query.
- Run custom queries where permitted.
- View actual result rows.
- View column names and types.
- See actual SQL errors.
- Compare actual and expected output.
- Run individual test cases.
- Run all test cases.
- Experiment with modified data.
- Reset the database to its original problem state.

Use PGlite/PostgreSQL execution. Do not substitute hardcoded outputs or mock SQL execution.

Provide clear feedback when PGlite is not initialized, downloading, starting or unavailable.

# 8. INTERACTIVE SQL EXECUTION VISUALIZATION

This is a major feature.

Build a visualization that explains how SQL transforms input relations into result relations.

The visualization must be driven by actual query execution and actual data.

Support, as appropriate:

- Table input visualization.
- Selected columns.
- Filtered rows.
- Join matching.
- Intermediate result sets.
- Group formation.
- Aggregate calculation.
- HAVING filtering.
- Sorting.
- Final result.
- Duplicate detection.
- NULL handling.

For example, for a JOIN query:

1. Display the left table.
2. Display the right table.
3. Highlight the join columns.
4. Show the matching condition.
5. Show matching row pairs.
6. Show unmatched rows where relevant.
7. Construct the intermediate result.
8. Display the final output.

For GROUP BY:

1. Display the original rows.
2. Identify grouping keys.
3. Group matching rows.
4. Show aggregate calculations for each group.
5. Apply HAVING.
6. Display the resulting rows.

For WHERE:

1. Display all source rows.
2. Evaluate the predicate.
3. Highlight rows satisfying it.
4. Show excluded rows.
5. Display the resulting relation.

For ORDER BY:

1. Display the input rows.
2. Explain the selected sort keys.
3. Show the resulting order.
4. Explain ASC and DESC.

For NULL:

- Show the difference between NULL and ordinary values.
- Demonstrate IS NULL and IS NOT NULL.
- Explain three-valued logic.
- Show why equality comparisons with NULL do not behave like ordinary equality.

The animation must use the learner's actual input, query and database state.

Do not hardcode a visual walkthrough that only works for the default sample.

# 9. SQL LOGICAL QUERY PROCESSING AND ACTUAL EXECUTION

Teach the distinction between:

- SQL's logical query-processing model.
- The database engine's actual physical execution plan.

Explain the logical model using suitable examples:

FROM / JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT

Do not present this as a universal physical execution sequence.

Where supported, use actual PostgreSQL EXPLAIN and EXPLAIN ANALYZE output to explain the physical plan.

Explain:
- Scan operations.
- Join operations.
- Sorting.
- Aggregation.
- Filter conditions.
- Estimated rows.
- Actual rows when execution data is available.
- Planning and execution time when genuinely measured.

Do not invent plan nodes, runtime metrics or optimizer decisions.

Clearly distinguish estimated cost from actual elapsed time.

# 10. SQL EXPERIMENT LAB

Create interactive experiments that allow learners to change one variable at a time.

Examples:

- Change a WHERE condition and compare result rows.
- Change INNER JOIN to LEFT JOIN.
- Change join keys and inspect matching.
- Change GROUP BY columns.
- Move a condition from WHERE to HAVING and explain the difference.
- Change COUNT(*) to COUNT(column).
- Add duplicate records.
- Introduce NULL values.
- Change ORDER BY direction.
- Add or remove LIMIT.
- Compare subqueries and joins where both are valid.

Every experiment must:
- Explain the hypothesis.
- Let the learner change the query or dataset.
- Execute the actual SQL.
- Display the result difference.
- Explain why the result changed.
- Provide a conclusion.

# 11. DEBUGGING AND ERROR LEARNING

Teach real SQL debugging.

Support:
- Syntax errors.
- Invalid column names.
- Missing tables.
- Type mismatches.
- Ambiguous column references.
- Incorrect join conditions.
- NULL-related mistakes.
- Incorrect grouping.
- Aggregate mistakes.
- Duplicate row problems.

Show the actual error returned by PostgreSQL.

Explain:
1. What failed.
2. Where it failed when identifiable.
3. Why it failed.
4. How to diagnose it.
5. How to correct it.
6. How to prevent it next time.

Do not replace actual database errors with fabricated compiler messages.

# 12. SQL ALTERNATIVE APPROACH COMPARISON

For problems where multiple approaches are valid, teach the alternatives.

Examples:
- JOIN versus subquery.
- EXISTS versus IN.
- COUNT(*) versus COUNT(column).
- DISTINCT versus GROUP BY.
- WHERE versus HAVING.
- INNER JOIN versus LEFT JOIN.
- Multiple joins versus staged queries.

Explain:
- Whether both approaches are logically equivalent for the given data.
- Whether NULLs or duplicate rows change the result.
- Readability.
- Maintainability.
- Performance considerations.
- PostgreSQL planner behavior where verified.
- Which approach is preferable for this specific problem and why.

Never claim one SQL approach is universally faster without evidence.

# 13. TESTING AND CONTENT QUALITY

Every problem must have:
- Valid sample data.
- Schema validation.
- Expected output verified against actual PostgreSQL execution.
- Edge cases.
- Duplicate data tests where relevant.
- NULL tests where relevant.
- Empty result tests.
- Multiple matching rows tests where relevant.
- Query correctness tests.
- Explanation coverage checks.
- Visualization consistency checks.

Use automated tests to ensure the visualization matches the actual result.

Create explicit implementation states:

- Catalogued.
- Source verified.
- Schema complete.
- Sample data verified.
- Explanation complete.
- Query verified.
- Tests passing.
- Visualization implemented.
- Visualization verified.
- Alternative approaches explained.
- Educational review pending.
- Released.

Do not mark a problem complete simply because a title or query exists.

Human educational review requirements remain in force. Never mark content reviewed without actual human review.

# 14. ARCHITECTURE AND IMPLEMENTATION ORDER

Before implementation:

A. Audit the current SQL Studio.
B. Inspect the PGlite worker and initialization flow.
C. Inspect the SQL execution engine and database lifecycle.
D. Inspect the existing content models and exercise formats.
E. Inspect progress, persistence and recovery.
F. Inspect current tests and known limitations.
G. Identify reusable components and missing capabilities.

Then implement in this order:

1. Curriculum and problem catalogue.
2. Canonical SQL problem model.
3. Source and metadata verification.
4. SQL explanation and line annotation model.
5. Execution and result contract.
6. Schema and sample-data management.
7. Actual execution and test harness.
8. SQL logical-operation visualization infrastructure.
9. EXPLAIN and physical plan visualization.
10. Experiment and debugging infrastructure.
11. Problem-by-problem content and implementation.
12. Progress, assessment and persistence integration.
13. Automated validation and coverage reporting.
14. Cross-studio integration and regression tests.

Do not begin a broad visual redesign or final UI polish during this setup and implementation phase.

First complete the content, architecture, data models, execution infrastructure, visualization mechanics, problem coverage and tests.

Keep the existing visual design system and working interfaces. A functional baseline is acceptable during this stage; the final visual refinement comes after the required foundations are complete.

# 15. INTEGRATION AND REGRESSION SAFEGUARDS

- Do not break DSA or the other studios.
- Reuse shared infrastructure where appropriate.
- Do not force SQL-specific behavior into unrelated studio engines.
- Keep execution and visualization logic separate.
- Preserve deterministic execution and testability.
- Preserve local-only storage.
- Do not introduce network-dependent execution.
- Do not introduce fake execution results.
- Do not silently change approved product decisions.
- Do not commit, push, tag or deploy without explicit owner authorization.

# 16. FINAL DELIVERABLE AND CONTINUATION

After the SQL implementation, provide a truthful report containing:

1. Existing SQL implementation audited.
2. Approved curriculum coverage.
3. Problem bank size and source coverage.
4. Verified schemas and sample datasets.
5. Actual query execution coverage.
6. Line-by-line explanation coverage.
7. Alternative approach explanation coverage.
8. Interactive visualization coverage.
9. EXPLAIN plan coverage.
10. Experiment and debugging coverage.
11. Automated test results.
12. Remaining incomplete items.
13. Known limitations and external blockers.
14. Exact files and modules changed.
15. Confirmation that the other five studios remain functional.

Do not stop after producing an architecture document, a sample problem or a small demonstration.

Continue through all unblocked implementation batches. Maintain an exact progress ledger and resume from the next incomplete task.

The expected result is a complete SQL learning and execution environment, not a static SQL tutorial.

**Execution order remains mandatory: finish DSA first, then start SQL, then proceed to the remaining studio setup work before final UI design and polish.**
