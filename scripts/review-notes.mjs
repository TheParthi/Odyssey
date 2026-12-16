// Generate the per-lesson review notes and the curriculum coverage matrix, FROM THE CURRICULUM.
//
// Two documents that must not be written by hand.
//
// A reviewer pack listing 37 lessons, their objectives, their exercise kinds and the claims in
// their prose is exactly the kind of document that is true on the day it is written and wrong a
// week later, and a reviewer who finds one stale row stops trusting the other thirty-six. So it
// is generated: every id, title, objective, exercise kind and prose claim below is read out of
// the modules the application itself imports, and regenerating is one command.
//
//   node scripts/review-notes.mjs
//
// What it CANNOT do is decide whether a lesson teaches. That is `G-E`, it needs a person, and
// the documents this writes are the instrument for that review rather than a substitute for it.
// Every row therefore ends in an empty verdict column, and the header says so.
//
// Numbers quoted in prose are extracted by pattern and listed for checking. That is deliberately
// crude: the point is to hand a reviewer the list of claims a lesson makes, not to adjudicate
// them. `apps/web/src/content/*answer-keys.test.ts` is what adjudicates the ones a machine can.

import { readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

// The curriculum is TypeScript, and the point of this script is to read the *real* modules rather
// than a copy, so it borrows Vite's SSR loader instead of parsing the files. `npm run build` would
// fail long before this script ran if these modules did not compile, so there is nothing lost by
// skipping type checking here.
const vite = await createServer({ root: ROOT, server: { middlewareMode: true }, appType: 'custom', logLevel: 'warn' });
const load = async (rel) => vite.ssrLoadModule(`/${rel}`);

const STUDIOS = [
  { id: 'sql', title: 'SQL Studio', module: 'M04', keys: 'apps/web/src/content/answer-keys.test.ts', file: 'apps/web/src/content/sql-curriculum.ts', exportName: 'SQL_CURRICULUM', engine: 'PGlite 0.6.1 — real PostgreSQL in WebAssembly' },
  { id: 'dsa', title: 'Data Structures Studio', module: 'M03-A', keys: 'apps/web/src/content/dsa-answer-keys.test.ts', file: 'apps/web/src/content/dsa-curriculum.ts', exportName: 'DSA_CURRICULUM', engine: 'dsa-ref@1 — reference structures, counters incremented at the comparison site' },
  { id: 'programming', title: 'Programming Studio', module: 'M01', keys: 'apps/web/src/content/prog-answer-keys.test.ts', file: 'apps/web/src/content/prog-curriculum.ts', exportName: 'PROG_CURRICULUM', engine: 'ody@1 — a tree-walking interpreter, no eval' },
  { id: 'engineering', title: 'Engineering Practice Studio', module: 'M09 t1–2', keys: 'apps/web/src/content/eng-answer-keys.test.ts', file: 'apps/web/src/content/eng-curriculum.ts', exportName: 'ENG_CURRICULUM', engine: 'A Git object model with a real three-way merge' },
  { id: 'system-design', title: 'System Design Studio', module: 'M07', keys: 'apps/web/src/content/sysdesign-answer-keys.test.ts', file: 'apps/web/src/content/sysdesign-curriculum.ts', exportName: 'SYS_CURRICULUM', engine: 'A stated queueing model (M/M/1)' },
  { id: 'lld', title: 'Low-Level Design Studio', module: 'M05', keys: 'apps/web/src/content/lld-answer-keys.test.ts', file: 'apps/web/src/content/lld-curriculum.ts', exportName: 'LLD_CURRICULUM', engine: 'A design checker over the learner’s own diagram' },
];

/** Exercise kinds, and whether Odyssey can mark one by executing something. */
const MARKING = {
  choice: ['machine', 'One correct option; marked by comparison, no execution involved.'],
  predict: ['machine', 'A number, locked before execution and then compared with what the engine produced.'],
  'write-query': ['executed', 'Both the learner’s query and a reference query are run against the real engine and their result sets compared.'],
  'write-operations': ['executed', 'The learner’s operations and the reference operations are both executed from the same start state and the structures compared.'],
  'write-program': ['executed', 'The learner’s program is run against cases. Nothing looks at the source text.'],
  explain: ['self', 'Free text. Odyssey does not grade it and does not pretend to: a model answer is shown and the learner marks their own.'],
};

const NUMBER = /\b\d[\d,]*(?:\.\d+)?\s*(?:%|ms|rows?|s\b)?/g;

function claims(lesson) {
  const out = new Set();
  for (const b of lesson.blocks) {
    for (const m of b.body.match(NUMBER) ?? []) {
      const t = m.trim();
      // Single digits are almost always list positions or small counts in prose; a claim worth
      // a reviewer's attention has more than one digit or a unit.
      if (/^\d$/.test(t)) continue;
      out.add(t);
    }
  }
  return [...out];
}

const curricula = [];
for (const s of STUDIOS) {
  const mod = await load(s.file);
  const curriculum = mod[s.exportName];
  if (curriculum === undefined) throw new Error(`${s.file} does not export ${s.exportName}`);
  curricula.push({ ...s, curriculum });
}

// Does a studio's answer-key test actually reach a given lesson? Two ways it can: by naming the
// lesson id, or by walking the whole curriculum with `lessonOrder`, which reaches every lesson by
// construction. A lesson reached by neither is a real gap, and the matrix has to say so rather
// than print the same reassuring sentence in all thirty-seven rows.
for (const s of curricula) {
  const text = readFileSync(`${ROOT}/${s.keys}`, 'utf8');
  const walks = text.includes(`lessonOrder(${s.exportName})`);
  s.keysText = text;
  s.keysWalk = walks;
  s.covers = (id) => walks || text.includes(id);
  s.keysHow = walks
    ? `walks the whole curriculum with \`lessonOrder\`, so every lesson is reached`
    : `names lessons individually`;
}

const contracts = await load('packages/contracts/src/curriculum.ts');
const { lessonOrder } = contracts;

/* ------------------------------------------------- 1. per-lesson review notes */

const notes = [];
notes.push('# Per-lesson review notes — all six studios');
notes.push('');
notes.push('**GENERATED. Do not edit by hand.** `node scripts/review-notes.mjs` rewrites this file');
notes.push('from the curriculum modules the application itself imports, so nothing here can drift');
notes.push('from what a learner sees. Regenerate it after any content change.');
notes.push('');
notes.push('**Status: NO LESSON IN THIS DOCUMENT HAS BEEN REVIEWED BY A HUMAN.** Every lesson reports');
notes.push('`not reviewed yet` on the page, every `reviewedBy` in the curriculum is `null`, and gate');
notes.push('`G-E` is open. This document is the *instrument* for that review. It is not a record of');
notes.push('one, and a filled-in verdict column is the only thing that would make it one.');
notes.push('');
notes.push('## How to use it');
notes.push('');
notes.push('For each lesson you are assigned:');
notes.push('');
notes.push('1. Open the lesson in the product and read it as a learner would, in order.');
notes.push('2. Work every exercise. The ones marked **executed** run your answer; the ones marked');
notes.push('   **self-marked** do not, and those are where a wrong model answer hides longest.');
notes.push('3. Check each claim in the **Numbers claimed** row against the product. They are');
notes.push('   re-measured by the answer-key tests on every run, so a mismatch is a defect in the');
notes.push('   tests as much as in the prose — say so if you find one.');
notes.push('4. Answer the four questions under the lesson. Write the answer down even when it is');
notes.push('   "fine": a review with no record of what was looked at is not a review.');
notes.push('');
notes.push('The four questions, for every lesson:');
notes.push('');
notes.push('- **Q1 — objective.** Does the lesson deliver the objective stated for it, or something near it?');
notes.push('- **Q2 — reasoning.** Is anything *correct in its answer and wrong in its reasoning*? This is');
notes.push('  the error class Phase 1 produced and it reads perfectly, so it is asked first and loudest.');
notes.push('- **Q3 — the exercises.** Could a learner pass them without understanding, or fail them while');
notes.push('  understanding?');
notes.push('- **Q4 — what is missing.** What would a learner still not know that the objective implies they should?');
notes.push('');

let lessonCount = 0;
let exerciseCount = 0;
const kindTotals = new Map();

for (const s of curricula) {
  notes.push(`---`);
  notes.push('');
  notes.push(`## ${s.title} (\`${s.module}\`)`);
  notes.push('');
  notes.push(`**Engine** — ${s.engine}`);
  notes.push('');
  const order = lessonOrder(s.curriculum);
  notes.push(`**${order.length} lessons.** Units: ${s.curriculum.units.map((u) => u.title).join(' · ')}`);
  notes.push('');
  for (const { unit, lesson } of order) {
    lessonCount += 1;
    notes.push(`### \`${lesson.id}\` — ${lesson.title}`);
    notes.push('');
    notes.push(`| | |`);
    notes.push(`|---|---|`);
    notes.push(`| Unit | ${unit.title} |`);
    notes.push(`| Objective | ${lesson.objective} |`);
    notes.push(`| Prose blocks | ${lesson.blocks.length} (${lesson.blocks.map((b) => b.kind).join(', ')}) |`);
    const c = claims(lesson);
    notes.push(`| Numbers claimed | ${c.length === 0 ? '— none in prose —' : c.map((x) => `\`${x}\``).join(', ')} |`);
    notes.push(`| Reviewed by | **null — not reviewed** |`);
    notes.push(`| Source | ${lesson.provenance.source} |`);
    notes.push('');
    notes.push(`| # | Exercise | Kind | Marked | How |`);
    notes.push(`|---|---|---|---|---|`);
    for (const [i, e] of lesson.exercises.entries()) {
      exerciseCount += 1;
      kindTotals.set(e.kind, (kindTotals.get(e.kind) ?? 0) + 1);
      const [how, detail] = MARKING[e.kind] ?? ['unknown', 'This kind is not described in review-notes.mjs — add it.'];
      notes.push(`| ${i + 1} | \`${e.id}\` | ${e.kind} | ${how} | ${detail} |`);
    }
    notes.push('');
    notes.push(`**Q1 objective** · **Q2 reasoning** · **Q3 exercises** · **Q4 what is missing**`);
    notes.push('');
    notes.push(`> _Reviewer, write here. Initials and date._`);
    notes.push('');
  }
}

notes.push('---');
notes.push('');
notes.push('## Totals');
notes.push('');
notes.push(`| | |`);
notes.push(`|---|---|`);
notes.push(`| Lessons | ${lessonCount} |`);
notes.push(`| Exercises | ${exerciseCount} |`);
for (const [k, v] of [...kindTotals].sort()) {
  notes.push(`| \`${k}\` exercises | ${v} (${MARKING[k]?.[0] ?? 'unknown'}) |`);
}
notes.push(`| Lessons reviewed by a human | **0** |`);
notes.push('');
notes.push('An **executed** exercise is one Odyssey marks by running something. A **self**-marked one');
notes.push('is one it will not pretend to grade. The second number is the one a reviewer should spend');
notes.push('their time on, because nothing else checks it.');
notes.push('');

writeFileSync(`${ROOT}/docs/content/review-notes.md`, notes.join('\n'), 'utf8');

/* --------------------------------------------- 2. curriculum coverage matrix */

const matrix = [];
matrix.push('# Curriculum coverage matrix');
matrix.push('');
matrix.push('**GENERATED. Do not edit by hand.** `node scripts/review-notes.mjs` rewrites it.');
matrix.push('');
matrix.push('Every stated learning objective in the first release, the lesson that owns it, the');
matrix.push('exercises that assess it, how each is marked, and what evidence exists that the');
matrix.push('assessment works. Generated from the curriculum modules, so a lesson added without an');
matrix.push('objective or an objective with no exercise shows up here as a gap rather than being');
matrix.push('absent from the document.');
matrix.push('');
matrix.push('All six curricula also pass `apps/web/src/learning/conformance.test.ts`, which holds every');
matrix.push('studio to the platform rules a reviewer could otherwise only check by reading six');
matrix.push('codebases: globally unique ids, a prompt and hint and explanation on every exercise, a');
matrix.push('distinct reason for every wrong option, a model answer on every self-marked exercise, a');
matrix.push('refusal to mark an execution-only exercise without executing it, and every lesson still');
matrix.push('flagged unreviewed until a human reviews it.');
matrix.push('');
matrix.push('**The evidence column is about machinery, not about teaching.** "Re-measured"');
matrix.push('means a test runs the engine and checks the figure; it does not mean anyone has judged');
matrix.push('whether the lesson teaches the objective. That judgement is `G-E` and it is open for all');
matrix.push(`${lessonCount} lessons.`);
matrix.push('');

for (const s of curricula) {
  matrix.push(`## ${s.title} (\`${s.module}\`)`);
  matrix.push('');
  matrix.push(`Answer keys: \`${s.keys.split('/').pop()}\` — ${s.keysHow}.`);
  matrix.push('');
  matrix.push('| Lesson | Objective | Exercises | Marking | Evidence the assessment runs | Human review |');
  matrix.push('|---|---|---|---|---|---|');
  for (const { lesson } of lessonOrder(s.curriculum)) {
    const kinds = [...new Set(lesson.exercises.map((e) => e.kind))];
    const marking = [...new Set(kinds.map((k) => MARKING[k]?.[0] ?? '?'))].join(' + ');
    const executed = kinds.some((k) => MARKING[k]?.[0] === 'executed');
    const selfOnly = kinds.every((k) => MARKING[k]?.[0] === 'self');
    const keyFile = s.keys.split('/').pop();
    const covered = s.covers(lesson.id);
    // Only a `predict` or an executed exercise carries a figure an engine can be asked to
    // reproduce. A `choice` exercise has an answer, not a measurement, so the key test can check
    // its shape and nothing more — and saying "re-measured against the engine" for one of those
    // would be exactly the kind of overstated claim this matrix exists to prevent.
    const measurable = kinds.some((k) => k === 'predict') || executed;
    const evidence = selfOnly
      ? '**None possible.** Self-marked only: nothing here can be verified by machine.'
      : !covered
        ? `**Not reached by \`${keyFile}\`** — no test re-measures this lesson's answers.`
        : executed
          ? `Key figures re-measured against the engine on every run (\`${keyFile}\`); the written exercise is verified both solvable and failable.`
          : measurable
            ? `Predicted figures re-measured against the engine on every run (\`${keyFile}\`).`
            : 'Structural checks only (`conformance.test.ts`): unique ids, a prompt, hint and explanation on every exercise, a distinct reason for every wrong option. No figure here for an engine to reproduce.';
    matrix.push(
      `| \`${lesson.id}\` | ${lesson.objective} | ${lesson.exercises.length} (${kinds.join(', ')}) | ${marking} | ${evidence} | **open** |`,
    );
  }
  matrix.push('');
}

/* The project lab is not lessons, and is listed as what it is. */
const projects = await load('apps/web/src/content/projects.ts');
matrix.push('## Project Engineering Lab (`M10`)');
matrix.push('');
matrix.push('Not lessons, so not objectives in the same sense: a project is one long piece of work');
matrix.push('with twelve parts. What is listed is what each project is marked by, and which part it');
matrix.push('cannot deliver.');
matrix.push('');
matrix.push('| Project | Engine | Milestones | Parts delivered | Not implementable | Human review |');
matrix.push('|---|---|---|---|---|---|');
for (const p of projects.PROJECTS) {
  const absent = p.parts.filter((x) => x.status === 'not-implementable');
  matrix.push(
    `| ${p.number}. ${p.title} | ${p.engine} | ${p.milestones.length} | ${p.parts.length - absent.length} of ${p.parts.length} | ${absent.map((a) => `${a.n} ${a.title}`).join(', ') || '—'} | **open** |`,
  );
}
matrix.push('');
matrix.push(`**${projects.PLANNED_PROJECTS.length} further projects are behind the evaluation gate**, which has not run.`);
matrix.push('');
matrix.push('## Gaps this matrix shows');
matrix.push('');
const gaps = [];
for (const s of curricula) {
  for (const { lesson } of lessonOrder(s.curriculum)) {
    if (lesson.exercises.length === 0) gaps.push(`\`${lesson.id}\` has no exercises at all.`);
    if (lesson.objective.trim().length === 0) gaps.push(`\`${lesson.id}\` states no objective.`);
    const kinds = new Set(lesson.exercises.map((e) => e.kind));
    if (lesson.exercises.length > 0 && [...kinds].every((k) => MARKING[k]?.[0] === 'self')) {
      gaps.push(`\`${lesson.id}\` is assessed only by self-marking, so nothing verifies the learner reached its objective.`);
    }
    if (!s.covers(lesson.id)) {
      gaps.push(`\`${lesson.id}\` is not named anywhere in \`${s.keys}\`, so no test re-measures its answers.`);
    }
  }
}
if (gaps.length === 0) {
  matrix.push('Four checks run when this file is generated: every lesson states an objective, every');
  matrix.push('lesson carries at least one exercise, no lesson is assessed by self-marking alone, and');
  matrix.push("every lesson is reached by its studio's answer-key test. All four pass. That is the whole of");
  matrix.push('what this matrix can establish — none of it is evidence that a lesson teaches well.');
} else {
  for (const g of gaps) matrix.push(`- ${g}`);
}
matrix.push('');

writeFileSync(`${ROOT}/docs/validation/19-curriculum-coverage-matrix.md`, matrix.join('\n'), 'utf8');

console.log(`review-notes — ${lessonCount} lessons, ${exerciseCount} exercises`);
console.log('  docs/content/review-notes.md');
console.log('  docs/validation/19-curriculum-coverage-matrix.md');

await vite.close();
