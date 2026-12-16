import { ALGORITHM_FOR_PROBLEM } from '@odyssey/engine-dsa/algo';
import { learnerAttribution } from '@odyssey/ui';
import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../../../content/dsa-bank/catalogue.generated.js';
import { PLANNED_PROJECTS, PROJECTS } from '../../../content/projects.js';
import { SQL_CATALOGUE } from '../../../content/sql-bank/catalogue.generated.js';
import { statusOf as dsaStatus } from '../../dsa/bank/status.js';
import { neutral, statusOf as sqlStatus } from './status.js';

/** Text a learner reads carries no file names, commands, module codes or source brand names. */
const MAINTAINER = /\.tsx?\b|\.jsonl\b|e2e\/|npm run|docs\/|owner’s browser|you supplied|test suite|workspace sweep|conformance test|@odyssey\/|\bM0\d\b|tranche|research-required|§/;
const BRAND = /LeetCode|TakeUForward|\bTUF\b|\bdoocs\b/i;

describe('learner wording', () => {
  it('in every SQL status ladder', () => {
    for (const e of SQL_CATALOGUE) {
      for (const line of sqlStatus(e)) {
        expect(line.basis, `${e.id} ${line.id}`).not.toMatch(MAINTAINER);
        expect(line.basis, `${e.id} ${line.id}`).not.toMatch(BRAND);
      }
    }
  });

  it('in every DSA status ladder', () => {
    const built = CATALOGUE.filter((e) => ALGORITHM_FOR_PROBLEM.has(e.id));
    for (const e of [...built.slice(0, 40), CATALOGUE.find((x) => !ALGORITHM_FOR_PROBLEM.has(x.id))!]) {
      for (const line of dsaStatus(e)) expect(line.basis, `${e.id} ${line.id}`).not.toMatch(MAINTAINER);
    }
  });

  it('in the Project Lab', () => {
    expect(JSON.stringify([PROJECTS.map((p) => [p.dependsOn, p.parts]), PLANNED_PROJECTS])).not.toMatch(MAINTAINER);
  });

  it('in a value’s attribution', () => {
    expect(learnerAttribution('docs/content/dsa; not reviewed yet')).toBe('Written for Odyssey; not reviewed yet');
    expect(learnerAttribution('measured from dsa-ref@1 and pinned by dsa-answer-keys.test.ts; not reviewed yet')).toBe('measured from dsa-ref@1 and checked by an automated test; not reviewed yet');
  });

  it('names a source by its reference number', () => {
    expect(neutral('Rebuilt to follow this page (and LeetCode 586): one column.')).toBe('Rebuilt to follow this page (and source reference 586): one column.');
    expect(neutral('TakeUForward’s different task has its own workspace.')).toBe('The source’s different task has its own workspace.');
  });
});
