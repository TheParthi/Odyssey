// @vitest-environment node
// Real PGlite, so this file runs in node rather than jsdom: it starts a PostgreSQL.
import { PGlite } from '@electric-sql/pglite';
import { runHttpCases } from '@odyssey/engine-http';
import { runTests } from '@odyssey/engine-prog';
import {
  LIBRARY_DATASET_ID,
  PGliteSqlEngine,
  verifyWriteQuery,
  type PGliteLike,
} from '@odyssey/engine-sql';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { EVALUATION_GATE, PLANNED_PROJECTS, PROJECTS } from './projects.js';
import type { Project, Work } from './project-types.js';

/**
 * Every claim the Project Engineering Lab makes, re-checked against the real engines.
 *
 * The same discipline as the studios' answer keys, and for the same reason: a project is hours
 * of someone's time, and a milestone whose cases cannot be passed — or cannot be failed — is
 * worse than no milestone. So for each piece of work:
 *
 *  1. A **reference solution** is written here and required to pass.
 *  2. A **deliberately wrong** solution is required to fail.
 *  3. The injected defect is required to be a real defect: its starter must fail its own cases,
 *     and the fix must pass them.
 *
 * The reference solutions live here and not in the content, because the content is what a
 * learner reads.
 */

const byId = new Map(PROJECTS.map((p) => [p.id, p]));
const project = (id: string): Project => {
  const p = byId.get(id);
  if (p === undefined) throw new Error(`no project ${id}`);
  return p;
};
const milestone = (id: string, msId: string) => {
  const m = project(id).milestones.find((x) => x.id === msId);
  if (m === undefined) throw new Error(`no milestone ${msId} in ${id}`);
  return m;
};

const odyCases = (w: Work) => {
  if (w.engine !== 'ody') throw new Error('not Ody work');
  return w.cases;
};
const httpCases = (w: Work) => {
  if (w.engine !== 'http') throw new Error('not HTTP work');
  return w.cases;
};
const sqlWork = (w: Work) => {
  if (w.engine !== 'sql') throw new Error('not SQL work');
  return w;
};

/* ------------------------------------------------------ the module's shape */

describe('the registry keeps the shape M10 was approved with', () => {
  it('holds all ten candidates between the implemented and the planned', () => {
    expect(PROJECTS.length + PLANNED_PROJECTS.length).toBe(10);
  });

  it('implements three — the ceiling 04 §R23 sets — and numbers them 1, 2, 3', () => {
    expect(PROJECTS.map((p) => p.number)).toEqual([1, 2, 3]);
  });

  it('puts every unimplemented project behind the evaluation gate', () => {
    expect(PLANNED_PROJECTS.every((p) => p.behindGate)).toBe(true);
    expect(PLANNED_PROJECTS.map((p) => p.number)).toEqual([4, 5, 6, 7, 8, 9, 10]);
  });

  it('keeps the gate, with evidence named for each question', () => {
    expect(EVALUATION_GATE.length).toBeGreaterThanOrEqual(3);
    for (const g of EVALUATION_GATE) expect(g.evidenceNeeded.length).toBeGreaterThan(20);
  });

  it('gives each project a different engine, so they are not three skins on one', () => {
    expect(new Set(PROJECTS.map((p) => p.engine)).size).toBe(PROJECTS.length);
  });

  for (const p of PROJECTS) {
    describe(`project ${String(p.number)} — ${p.title}`, () => {
      it('has all twelve parts, numbered 1 to 12', () => {
        expect(p.parts.map((x) => x.n)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      });

      it('states a reason for every part it cannot deliver, and never skips one silently', () => {
        for (const part of p.parts) {
          if (part.status === 'not-implementable') {
            expect(part.absent === undefined ? '' : part.absent).not.toBe('');
          }
        }
      });

      it('marks deployment, and only deployment, as not implementable', () => {
        const absent = p.parts.filter((x) => x.status === 'not-implementable');
        expect(absent.map((x) => x.n)).toEqual([11]);
      });

      it('has a consequence written for every option of every decision', () => {
        for (const d of p.decisions) {
          expect(d.options.length).toBeGreaterThanOrEqual(2);
          for (const o of d.options) {
            expect(typeof d.consequence[o]).toBe('string');
            expect((d.consequence[o] ?? '').length).toBeGreaterThan(40);
          }
        }
      });

      it('uses one engine throughout: milestones, defect and change agree with the project', () => {
        for (const m of p.milestones) expect(m.engine).toBe(p.engine);
        expect(p.defect.engine).toBe(p.engine);
        expect(p.change.engine).toBe(p.engine);
      });

      it('has unique milestone ids and a hint for every one', () => {
        expect(new Set(p.milestones.map((m) => m.id)).size).toBe(p.milestones.length);
        for (const m of p.milestones) expect(m.hints.length).toBeGreaterThan(0);
      });

      it('asks something in its quality review', () => {
        expect(p.review.length).toBeGreaterThanOrEqual(4);
      });
    });
  }
});

/* ---------------------------------------------- project 1 — Ody, unchanged */

describe('project 1 — the task tracker, against the interpreter', () => {
  const FULL = `def add(tasks, description):
    tasks.append({"description": description, "done": False})
    return tasks

def outstanding(tasks):
    out = []
    for t in tasks:
        if t["done"] == False:
            out.append(t)
    return out

def complete(tasks, index):
    if index < len(tasks):
        tasks[index]["done"] = True
    return tasks

def report(tasks):
    done = 0
    for t in tasks:
        if t["done"] == True:
            done = done + 1
    return str(done) + " of " + str(len(tasks)) + " done"
`;

  it('passes every milestone with one reference solution', () => {
    for (const m of project('proj-01-tracker').milestones) {
      const out = runTests(FULL, odyCases(m));
      expect(out.allPassed, `${m.id}: ${out.cases.filter((c) => !c.passed).map((c) => c.name).join(', ')}`).toBe(true);
    }
  });

  it('fails every milestone when the functions do nothing', () => {
    const empty = 'def add(tasks, description):\n    return tasks\n\ndef outstanding(tasks):\n    return []\n\ndef complete(tasks, index):\n    return tasks\n\ndef report(tasks):\n    return ""\n';
    const failures = project('proj-01-tracker').milestones.filter(
      (m) => !runTests(empty, odyCases(m)).allPassed,
    );
    expect(failures.length).toBe(project('proj-01-tracker').milestones.length);
  });

  it('the injected defect really is one: the starter fails its own cases', () => {
    const d = project('proj-01-tracker').defect;
    expect(runTests(d.starter, odyCases(d)).allPassed).toBe(false);
  });

  it('and the fix passes them', () => {
    const d = project('proj-01-tracker').defect;
    expect(runTests(FULL, odyCases(d)).allPassed).toBe(true);
  });

  it('the change request is passable, and the starter does not already pass it', () => {
    const c = project('proj-01-tracker').change;
    expect(runTests(c.starter, odyCases(c)).allPassed).toBe(false);
    const solved = `def add(tasks, description):
    tasks.append({"description": description, "done": False})
    return tasks

def outstanding(tasks):
    high = []
    normal = []
    for t in tasks:
        if t["done"] == False:
            if t.get("priority", "normal") == "high":
                high.append(t)
            else:
                normal.append(t)
    out = []
    for t in high:
        out.append(t)
    for t in normal:
        out.append(t)
    return out
`;
    expect(runTests(solved, odyCases(c)).allPassed).toBe(true);
  });
});

/* ------------------------------------------- project 3 — HTTP, the handler */

const API_SOLUTION = `books = []
next_id = 1

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    method = request["method"]
    parts = request["path"].split("/")
    if len(parts) < 2 or parts[1] != "books":
        return {"status": 404, "body": {"error": "not found"}}
    if len(parts) == 2:
        if method == "GET":
            limit = int(request["query"].get("limit", str(len(books))))
            offset = int(request["query"].get("offset", "0"))
            page = []
            i = offset
            while i < len(books) and len(page) < limit:
                page.append(books[i])
                i = i + 1
            return {"status": 200, "body": {"books": page}}
        if method == "POST":
            body = request["body"]
            if body == None:
                return {"status": 400, "body": {"error": "title is required"}}
            title = body.get("title", "")
            if title == "":
                return {"status": 400, "body": {"error": "title is required"}}
            book = {"id": next_id, "title": title}
            books.append(book)
            next_id = next_id + 1
            return {"status": 201, "body": book}
        return {"status": 405, "body": {"error": "method not allowed"}}
    book = find(int(parts[2]))
    if book == None:
        return {"status": 404, "body": {"error": "not found"}}
    if method == "GET":
        return {"status": 200, "body": {"book": book}}
    if method == "DELETE":
        books.remove(book)
        return {"status": 204}
    return {"status": 405, "body": {"error": "method not allowed"}}
`;

describe('project 3 — the library API, against the HTTP engine', () => {
  it('passes every milestone with one reference handler', () => {
    for (const m of project('proj-03-api').milestones) {
      const out = runHttpCases(API_SOLUTION, httpCases(m));
      const failed = out.cases
        .filter((c) => !c.passed)
        .map((c) => `${c.name}: ${c.steps.filter((s) => !s.passed).map((s) => `${s.actual} != ${s.expected} ${s.fault ?? ''}`).join('; ')}`)
        .join(' | ');
      expect(out.allPassed, `${m.id}: ${failed}`).toBe(true);
    }
  });

  it('fails when the handler answers 200 to everything', () => {
    const lazy = 'def handle(request):\n    return {"status": 200, "body": {}}\n';
    const failing = project('proj-03-api').milestones.filter(
      (m) => !runHttpCases(lazy, httpCases(m)).allPassed,
    );
    expect(failing.length).toBe(project('proj-03-api').milestones.length);
  });

  it('every milestone can be failed as well as passed, case by case', () => {
    // A milestone whose cases all pass an empty handler is not a milestone.
    const nothing = 'def handle(request):\n    return {"status": 500}\n';
    for (const m of project('proj-03-api').milestones) {
      const out = runHttpCases(nothing, httpCases(m));
      expect(out.passed, m.id).toBe(0);
    }
  });

  it('the injected defect really is one, and the fix really fixes it', () => {
    const d = project('proj-03-api').defect;
    const broken = runHttpCases(d.starter, httpCases(d));
    expect(broken.allPassed).toBe(false);
    // The first case — the book that exists — must still pass, or the symptom is not the
    // symptom described: the report says existing books work.
    expect(broken.cases[0]?.steps[0]?.passed).toBe(true);

    const fixed = `books = [{"id": 1, "title": "Dune"}]

def find(book_id):
    for b in books:
        if b["id"] == book_id:
            return b
    return None

def handle(request):
    parts = request["path"].split("/")
    if len(parts) == 2:
        return {"status": 200, "body": {"books": books}}
    book = find(int(parts[2]))
    if book == None:
        return {"status": 404, "body": {"error": "not found"}}
    return {"status": 200, "body": {"book": book}}
`;
    expect(runHttpCases(fixed, httpCases(d)).allPassed).toBe(true);
  });

  it('the change request is passable, and the starter does not already pass it', () => {
    const c = project('proj-03-api').change;
    expect(runHttpCases(c.starter, httpCases(c)).allPassed).toBe(false);
    expect(runHttpCases(API_SOLUTION, httpCases(c)).allPassed).toBe(true);
  });

  it('the starter still passes the case that protects the clients in the field', () => {
    // The point of that case is that it passed BEFORE the change too. If it did not, the
    // change request would be asking the learner to fix something, not to extend it.
    const c = project('proj-03-api').change;
    const out = runHttpCases(c.starter, httpCases(c));
    const fieldCase = out.cases.find((x) => x.name.includes('field'));
    expect(fieldCase?.passed).toBe(true);
  });
});

/* -------------------------------------- project 2 — SQL, against real PostgreSQL */

describe('project 2 — the borrowing report, against real PostgreSQL', () => {
  let engine: PGliteSqlEngine;

  beforeAll(async () => {
    const db = (await PGlite.create()) as unknown as PGliteLike;
    engine = new PGliteSqlEngine(db, {
      datasetId: 'staffing-v2',
      datasetHash: 'sha256-test',
      contentVersion: 'test',
    });
    await engine.prepare({ sql: 'select 1', datasetId: LIBRARY_DATASET_ID });
  }, 120_000);

  afterAll(async () => {
    if (!engine.disposed) await engine.dispose();
  });

  const verify = async (work: ReturnType<typeof sqlWork>, learnerSql: string) =>
    verifyWriteQuery(
      engine,
      { expectedColumns: work.expectColumns, expectedRowCount: null },
      learnerSql,
      {
        referenceSql: work.reference,
        datasetId: LIBRARY_DATASET_ID,
        ...(work.ordered === true ? { ordered: true } : {}),
      },
    );

  it("every milestone's own reference query passes the milestone", async () => {
    for (const m of project('proj-02-library').milestones) {
      const w = sqlWork(m);
      const v = await verify(w, w.reference);
      expect(v.status, `${m.id}: ${JSON.stringify(v)}`).toBe('pass');
    }
  });

  it('a query that returns the wrong thing fails every milestone', async () => {
    for (const m of project('proj-02-library').milestones) {
      const w = sqlWork(m);
      const v = await verify(w, 'select 1 as outstanding');
      expect(v.status, m.id).not.toBe('pass');
    }
  });

  it('the starter does not already pass its own milestone', async () => {
    for (const m of project('proj-02-library').milestones) {
      const w = sqlWork(m);
      const v = await verify(w, w.starter);
      expect(v.status, `${m.id} starter already passes`).not.toBe('pass');
    }
  });

  it('the injected defect is a real defect: it runs, returns rows, and is wrong', async () => {
    const d = sqlWork(project('proj-02-library').defect);
    const broken = await verify(d, d.starter);
    expect(broken.status).toBe('fail');
    // The point of this defect is that it is NOT an error. A fault would be a different lesson.
    if (broken.status === 'fail') expect(broken.reason).toMatch(/rows/);
  });

  it('and the correction passes', async () => {
    const d = sqlWork(project('proj-02-library').defect);
    const fixed = await verify(d, d.reference);
    expect(fixed.status).toBe('pass');
  });

  it('the defect loses exactly the hundred members the symptom describes', async () => {
    const d = sqlWork(project('proj-02-library').defect);
    const broken = await engine.execute({ sql: d.starter, datasetId: LIBRARY_DATASET_ID });
    const fixed = await engine.execute({ sql: d.reference, datasetId: LIBRARY_DATASET_ID });
    expect(fixed.output.value.rows.length - broken.output.value.rows.length).toBe(100);
  });

  it('the change request is passable, and the starter does not already pass it', async () => {
    const c = sqlWork(project('proj-02-library').change);
    expect((await verify(c, c.starter)).status).not.toBe('pass');
    expect((await verify(c, c.reference)).status).toBe('pass');
  });
});
