import { lldCredit, t, type LldProblem } from '../types.js';

export type RegOp =
  | { readonly op: 'course'; readonly code: string; readonly credits: number; readonly prereqs: ReadonlyArray<string> }
  | { readonly op: 'section'; readonly id: string; readonly course: string; readonly capacity: number; readonly day: string; readonly start: number; readonly end: number }
  | { readonly op: 'student'; readonly name: string; readonly completed: ReadonlyArray<string>; readonly maxCredits: number }
  | { readonly op: 'open' }
  | { readonly op: 'close' }
  | { readonly op: 'enroll'; readonly student: string; readonly section: string }
  | { readonly op: 'drop'; readonly student: string; readonly section: string }
  | { readonly op: 'roster'; readonly section: string }
  | { readonly op: 'schedule'; readonly student: string };

class Course {
  constructor(readonly code: string, readonly credits: number, readonly prereqs: ReadonlyArray<string>) {}
  missing(completed: ReadonlySet<string>): string[] {
    return this.prereqs.filter((p) => !completed.has(p));
  }
}

class TimeSlot {
  constructor(readonly day: string, readonly start: number, readonly end: number) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 24 || start >= end) throw new Error('Invalid time slot');
  }
  /** Half-open intervals: a class ending at 11 does not clash with one starting at 11. */
  overlaps(o: TimeSlot): boolean {
    return this.day === o.day && this.start < o.end && o.start < this.end;
  }
  label(): string {
    return `${this.day} ${String(this.start)}–${String(this.end)}`;
  }
}

class Student {
  readonly sections: Section[] = [];
  readonly completed: ReadonlySet<string>;
  constructor(readonly name: string, completed: ReadonlyArray<string>, readonly maxCredits: number) {
    this.completed = new Set(completed);
  }
  credits(): number {
    return this.sections.reduce((s, x) => s + x.course.credits, 0);
  }
}

class Waitlist {
  private readonly queue: Student[] = [];
  join(s: Student): number {
    this.queue.push(s);
    return this.queue.length;
  }
  has(s: Student): boolean {
    return this.queue.includes(s);
  }
  leave(s: Student): boolean {
    const i = this.queue.indexOf(s);
    if (i < 0) return false;
    this.queue.splice(i, 1);
    return true;
  }
  next(): Student | undefined {
    return this.queue.shift();
  }
  names(): string {
    return this.queue.length === 0 ? 'none' : this.queue.map((s) => s.name).join(', ');
  }
}

class Section {
  readonly roster: Student[] = [];
  readonly waitlist = new Waitlist();
  constructor(readonly id: string, readonly course: Course, readonly capacity: number, readonly slot: TimeSlot) {}
  full(): boolean {
    return this.roster.length >= this.capacity;
  }
  add(s: Student): void {
    this.roster.push(s);
    s.sections.push(this);
  }
  remove(s: Student): boolean {
    const i = this.roster.indexOf(s);
    if (i < 0) return false;
    this.roster.splice(i, 1);
    s.sections.splice(s.sections.indexOf(this), 1);
    return true;
  }
}

/** One eligibility check; returns a reason for every problem it finds (empty = fine). */
interface EnrollmentRule {
  violations(s: Student, sec: Section): string[];
}

class PrerequisiteRule implements EnrollmentRule {
  violations(s: Student, sec: Section): string[] {
    const miss = sec.course.missing(s.completed);
    return miss.length === 0 ? [] : [`missing prerequisite ${miss.join(', ')}`];
  }
}

class SameCourseRule implements EnrollmentRule {
  violations(s: Student, sec: Section): string[] {
    return s.sections.filter((x) => x.course === sec.course && x !== sec).map((x) => `already in ${x.id} for ${x.course.code}`);
  }
}

class TimeConflictRule implements EnrollmentRule {
  violations(s: Student, sec: Section): string[] {
    return s.sections.filter((x) => x.slot.overlaps(sec.slot)).map((x) => `clashes with ${x.id} (${x.slot.label()})`);
  }
}

class CreditLimitRule implements EnrollmentRule {
  violations(s: Student, sec: Section): string[] {
    const now = s.credits();
    return now + sec.course.credits > s.maxCredits ? [`credit limit ${String(s.maxCredits)} exceeded (${String(now)} + ${String(sec.course.credits)})`] : [];
  }
}

class Registrar {
  private readonly courses = new Map<string, Course>();
  private readonly sections = new Map<string, Section>();
  private readonly students = new Map<string, Student>();
  private readonly rules: ReadonlyArray<EnrollmentRule> = [new PrerequisiteRule(), new SameCourseRule(), new TimeConflictRule(), new CreditLimitRule()];
  private open = false;

  addCourse(code: string, credits: number, prereqs: ReadonlyArray<string>): string {
    if (!Number.isInteger(credits) || credits < 1) throw new Error('Credits must be a positive integer');
    for (const p of prereqs) if (!this.courses.has(p)) throw new Error(`Unknown prerequisite ${p}`);
    this.courses.set(code, new Course(code, credits, prereqs));
    return `course ${code} (${String(credits)} credits${prereqs.length === 0 ? '' : `, needs ${prereqs.join(', ')}`})`;
  }

  addSection(id: string, courseCode: string, capacity: number, slot: TimeSlot): string {
    const c = this.courses.get(courseCode);
    if (c === undefined) throw new Error(`Unknown course ${courseCode}`);
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
    this.sections.set(id, new Section(id, c, capacity, slot));
    return `section ${id}: ${courseCode}, ${slot.label()}, ${String(capacity)} seat${capacity === 1 ? '' : 's'}`;
  }

  addStudent(name: string, completed: ReadonlyArray<string>, maxCredits: number): string {
    this.students.set(name, new Student(name, completed, maxCredits));
    return `student ${name} (completed ${completed.length === 0 ? 'none' : completed.join(', ')}; max ${String(maxCredits)} credits)`;
  }

  setOpen(open: boolean): string {
    this.open = open;
    return `registration ${open ? 'open' : 'closed'}`;
  }

  enroll(name: string, id: string): string {
    const s = this.student(name);
    const sec = this.section(id);
    if (!this.open) return 'refused: registration is closed';
    if (sec.roster.includes(s) || sec.waitlist.has(s)) return `refused: ${name} is already in ${id}`;
    // Every rule runs, so the student sees all problems at once instead of fixing them one by one.
    const reasons = this.check(s, sec);
    if (reasons.length > 0) return `refused: ${reasons.join('; ')}`;
    if (sec.full()) return `${name} waitlisted for ${id} (#${String(sec.waitlist.join(s))})`;
    sec.add(s);
    return `${name} enrolled in ${id} (${String(sec.course.credits)} credits; ${String(s.credits())}/${String(s.maxCredits)})`;
  }

  drop(name: string, id: string): string {
    const s = this.student(name);
    const sec = this.section(id);
    if (!this.open) return 'refused: registration is closed';
    if (sec.waitlist.leave(s)) return `${name} left the waitlist for ${id}`;
    if (!sec.remove(s)) return `refused: ${name} is not in ${id}`;
    return `${name} dropped ${id}${this.promote(sec)}`;
  }

  roster(id: string): string {
    const sec = this.section(id);
    return `${id} ${String(sec.roster.length)}/${String(sec.capacity)}: ${sec.roster.length === 0 ? 'nobody' : sec.roster.map((x) => x.name).join(', ')}; waitlist: ${sec.waitlist.names()}`;
  }

  schedule(name: string): string {
    const s = this.student(name);
    const list = s.sections.length === 0 ? 'nothing' : s.sections.map((x) => `${x.id} ${x.slot.label()}`).join(', ');
    return `${name}: ${list}; ${String(s.credits())}/${String(s.maxCredits)} credits`;
  }

  /** A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined. */
  private promote(sec: Section): string {
    let out = '';
    for (let next = sec.waitlist.next(); next !== undefined; next = sec.waitlist.next()) {
      const reasons = this.check(next, sec);
      if (reasons.length > 0) {
        out += `; ${next.name} skipped (${reasons.join('; ')})`;
        continue;
      }
      sec.add(next);
      return `${out}; ${next.name} promoted from the waitlist`;
    }
    return out;
  }

  private check(s: Student, sec: Section): string[] {
    return this.rules.flatMap((r) => r.violations(s, sec));
  }

  private student(name: string): Student {
    const s = this.students.get(name);
    if (s === undefined) throw new Error(`Unknown student ${name}`);
    return s;
  }

  private section(id: string): Section {
    const s = this.sections.get(id);
    if (s === undefined) throw new Error(`Unknown section ${id}`);
    return s;
  }
}

function simulate(ops: ReadonlyArray<RegOp>): string[] {
  const r = new Registrar();
  return ops.map((o) => {
    switch (o.op) {
      case 'course':
        return r.addCourse(o.code, o.credits, o.prereqs);
      case 'section':
        return r.addSection(o.id, o.course, o.capacity, new TimeSlot(o.day, o.start, o.end));
      case 'student':
        return r.addStudent(o.name, o.completed, o.maxCredits);
      case 'open':
        return r.setOpen(true);
      case 'close':
        return r.setOpen(false);
      case 'enroll':
        return r.enroll(o.student, o.section);
      case 'drop':
        return r.drop(o.student, o.section);
      case 'roster':
        return r.roster(o.section);
      case 'schedule':
        return r.schedule(o.student);
    }
  });
}

const source = { number: 45, title: 'Course Registration System', level: 'Hard', origin: 'added-from-public-list' } as const;

const SETUP: RegOp[] = [
  { op: 'course', code: 'CS101', credits: 4, prereqs: [] },
  { op: 'course', code: 'CS201', credits: 4, prereqs: ['CS101'] },
  { op: 'course', code: 'MA101', credits: 3, prereqs: [] },
  { op: 'course', code: 'PH101', credits: 3, prereqs: [] },
  { op: 'section', id: 'CS101-A', course: 'CS101', capacity: 30, day: 'Thu', start: 9, end: 11 },
  { op: 'section', id: 'CS201-A', course: 'CS201', capacity: 2, day: 'Mon', start: 9, end: 11 },
  { op: 'section', id: 'CS201-B', course: 'CS201', capacity: 2, day: 'Wed', start: 9, end: 11 },
  { op: 'section', id: 'MA101-A', course: 'MA101', capacity: 30, day: 'Mon', start: 10, end: 12 },
  { op: 'section', id: 'PH101-A', course: 'PH101', capacity: 1, day: 'Tue', start: 14, end: 16 },
  { op: 'student', name: 'ana', completed: ['CS101'], maxCredits: 10 },
  { op: 'student', name: 'bo', completed: ['CS101'], maxCredits: 10 },
  { op: 'student', name: 'cy', completed: [], maxCredits: 6 },
  { op: 'student', name: 'dee', completed: ['CS101'], maxCredits: 10 },
  { op: 'open' },
];
const SETUP_LINES = [
  'course CS101 (4 credits)',
  'course CS201 (4 credits, needs CS101)',
  'course MA101 (3 credits)',
  'course PH101 (3 credits)',
  'section CS101-A: CS101, Thu 9–11, 30 seats',
  'section CS201-A: CS201, Mon 9–11, 2 seats',
  'section CS201-B: CS201, Wed 9–11, 2 seats',
  'section MA101-A: MA101, Mon 10–12, 30 seats',
  'section PH101-A: PH101, Tue 14–16, 1 seat',
  'student ana (completed CS101; max 10 credits)',
  'student bo (completed CS101; max 10 credits)',
  'student cy (completed none; max 6 credits)',
  'student dee (completed CS101; max 10 credits)',
  'registration open',
];
const enroll = (student: string, section: string): RegOp => ({ op: 'enroll', student, section });
const drop = (student: string, section: string): RegOp => ({ op: 'drop', student, section });

export const l45: LldProblem<ReadonlyArray<RegOp>, string[]> = {
  id: 'lld-45',
  source,
  credit: lldCredit(source, [
    { label: 'awesome-low-level-design — course registration system', url: 'https://github.com/ashishps1/awesome-low-level-design/blob/main/problems/course-registration-system.md' },
    { label: 'CSES analyses (phuongdinh1411) — course registration system LLD', url: 'https://phuongdinh1411.github.io/cses-analyses/low_level_design/course-registration-system' },
  ]),
  statement:
    'Design a university course registration system: courses with credits and prerequisites, sections with a capacity and a weekly time slot, and students with completed courses and a credit limit. While registration is open, students enroll or drop; every eligibility rule (prerequisites, one section per course, no time clash, credit limit) is checked and all problems are reported together. Full sections take a FIFO waitlist, and a freed seat goes to the first waitlisted student who is still eligible.',
  functional: ['Define courses, sections and students.', 'Open and close registration.', 'Enroll with all rule violations reported at once; waitlist when full.', 'Drop (or leave a waitlist) and promote the next eligible student.', 'Show rosters and student schedules.'],
  nonFunctional: ['New rules added without touching enroll().', 'Fair, deterministic waitlist order.', 'A student can never hold a seat that breaks a rule, even via promotion.'],
  clarifying: [
    { question: 'Report the first problem or all of them?', assumption: 'All, so the student can fix them in one go.' },
    { question: 'Do waitlisted courses count toward the credit limit?', assumption: 'No; only enrolled sections.' },
    { question: 'What if the first waitlisted student is no longer eligible?', assumption: 'They are skipped and removed, with the reason shown; the next one is tried.' },
  ],
  entities: [
    { name: 'Registrar', responsibility: 'Entry point; window, rules, promotion.' },
    { name: 'Course', responsibility: 'Code, credits, prerequisites.' },
    { name: 'Section', responsibility: 'Capacity, slot, roster, waitlist.' },
    { name: 'TimeSlot', responsibility: 'Day and hours; overlap test.' },
    { name: 'Student', responsibility: 'Completed courses, credit limit, current sections.' },
    { name: 'Waitlist', responsibility: 'FIFO queue of students for a section.' },
    { name: 'EnrollmentRule', responsibility: 'One eligibility check.' },
    { name: 'PrerequisiteRule', responsibility: 'Completed prerequisites.' },
    { name: 'SameCourseRule', responsibility: 'One section per course.' },
    { name: 'TimeConflictRule', responsibility: 'No overlapping slots.' },
    { name: 'CreditLimitRule', responsibility: 'Stay within the credit limit.' },
  ],
  relationships: [
    { from: 'Registrar', to: 'Course', kind: 'composition', multiplicity: '1 → 0..*', why: 'The catalogue of courses.' },
    { from: 'Registrar', to: 'Section', kind: 'composition', multiplicity: '1 → 0..*', why: 'Offered sections this term.' },
    { from: 'Registrar', to: 'Student', kind: 'composition', multiplicity: '1 → 0..*', why: 'Registered students.' },
    { from: 'Registrar', to: 'EnrollmentRule', kind: 'aggregation', multiplicity: '1 → 1..*', why: 'Checked in order on every enroll and promotion.' },
    { from: 'Section', to: 'Course', kind: 'association', multiplicity: '0..* → 1', why: 'Which course it teaches.' },
    { from: 'Section', to: 'TimeSlot', kind: 'composition', multiplicity: '1 → 1', why: 'When it meets.' },
    { from: 'Section', to: 'Waitlist', kind: 'composition', multiplicity: '1 → 1', why: 'Queue when the section is full.' },
    { from: 'Student', to: 'Section', kind: 'association', multiplicity: '0..* ↔ 0..*', why: 'Enrolled sections (roster is the back reference).' },
    { from: 'PrerequisiteRule', to: 'EnrollmentRule', kind: 'realization', multiplicity: '', why: 'Prerequisite check.' },
    { from: 'SameCourseRule', to: 'EnrollmentRule', kind: 'realization', multiplicity: '', why: 'Duplicate course check.' },
    { from: 'TimeConflictRule', to: 'EnrollmentRule', kind: 'realization', multiplicity: '', why: 'Clash check.' },
    { from: 'CreditLimitRule', to: 'EnrollmentRule', kind: 'realization', multiplicity: '', why: 'Load check.' },
  ],
  model: {
    types: [
      t('reg', 'Registrar', 'class', ['enroll:registration', 'drop:registration', 'roster:views', 'schedule:views', '-promote:waitlist', '-check:rules'], [['courses', 'course'], ['sections', 'section'], ['students', 'student'], ['rules', 'rule']]),
      t('course', 'Course', 'class', ['missing:catalogue']),
      t('section', 'Section', 'class', ['full:seats', 'add:seats', 'remove:seats'], [['course', 'course'], ['slot', 'slot'], ['waitlist', 'wait'], ['roster', null]]),
      t('slot', 'TimeSlot', 'class', ['overlaps:time', 'label:time']),
      t('student', 'Student', 'class', ['credits:load'], [['sections', 'section']]),
      t('wait', 'Waitlist', 'class', ['join:waitlist', 'leave:waitlist', 'next:waitlist', 'names:waitlist'], [['queue', null]]),
      t('rule', 'EnrollmentRule', 'interface', ['violations:rules']),
      t('pre', 'PrerequisiteRule', 'class', ['violations:rules'], [], ['rule']),
      t('same', 'SameCourseRule', 'class', ['violations:rules'], [], ['rule']),
      t('clash', 'TimeConflictRule', 'class', ['violations:rules'], [], ['rule']),
      t('cap', 'CreditLimitRule', 'class', ['violations:rules'], [], ['rule']),
    ],
  },
  patterns: [
    { name: 'Specification / rule list', where: 'EnrollmentRule implementations', why: 'Each rule is small and testable; adding one (e.g. year standing) does not touch enroll().' },
    { name: 'Re-validation on promotion', where: 'Registrar.promote', why: 'Eligibility checked at join time can be stale when the seat frees up.' },
    { name: 'Value object', where: 'TimeSlot', why: 'Overlap logic in one place, with half-open intervals.' },
  ],
  simulate,
  code: [
    { src: '/** Half-open intervals: a class ending at 11 does not clash with one starting at 11. */', what: 'Overlap definition.', why: 'Back-to-back classes are allowed.', how: 'start < other.end && other.start < end, same day.' },
    { src: '// Every rule runs, so the student sees all problems at once instead of fixing them one by one.', what: 'Collect all violations.', why: 'Better feedback than first-failure.', how: 'flatMap over the rule list.' },
    { src: 'if (sec.full()) return `${name} waitlisted for ${id} (#${String(sec.waitlist.join(s))})`;', what: 'Rules before capacity.', why: 'Ineligible students should not sit on a waitlist.', how: 'Only eligible students reach this line.' },
    { src: '/** A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined. */', what: 'Promotion with re-check.', why: 'A student may have enrolled elsewhere in the meantime.', how: 'Skip and report ineligible students, keep going.' },
    { src: 'return this.rules.flatMap((r) => r.violations(s, sec));', what: 'Single check path.', why: 'enroll and promote must agree.', how: 'Both call check().' },
  ],
  sample: [...SETUP, enroll('ana', 'CS201-A')],
  cases: [
    {
      name: 'enroll, clash, waitlist and promotion',
      kind: 'example',
      input: [...SETUP, enroll('ana', 'CS201-A'), enroll('bo', 'CS201-A'), enroll('dee', 'CS201-A'), enroll('ana', 'PH101-A'), enroll('ana', 'MA101-A'), drop('bo', 'CS201-A'), { op: 'roster', section: 'CS201-A' }, { op: 'schedule', student: 'ana' }],
      expected: [
        ...SETUP_LINES,
        'ana enrolled in CS201-A (4 credits; 4/10)',
        'bo enrolled in CS201-A (4 credits; 4/10)',
        'dee waitlisted for CS201-A (#1)',
        'ana enrolled in PH101-A (3 credits; 7/10)',
        'refused: clashes with CS201-A (Mon 9–11)',
        'bo dropped CS201-A; dee promoted from the waitlist',
        'CS201-A 2/2: ana, dee; waitlist: none',
        'ana: CS201-A Mon 9–11, PH101-A Tue 14–16; 7/10 credits',
      ],
      why: 'MA101-A (Mon 10–12) overlaps CS201-A (Mon 9–11); bo’s drop frees a seat for dee, who is still eligible.',
    },
    {
      name: 'promotion skips a student who became ineligible; closed window',
      kind: 'edge',
      input: [
        ...SETUP,
        enroll('ana', 'CS201-A'),
        enroll('bo', 'CS201-A'),
        enroll('dee', 'CS201-A'),
        enroll('cy', 'CS201-A'),
        enroll('dee', 'MA101-A'),
        enroll('dee', 'CS201-B'),
        drop('ana', 'CS201-A'),
        { op: 'roster', section: 'CS201-A' },
        { op: 'close' },
        enroll('bo', 'MA101-A'),
      ],
      expected: [
        ...SETUP_LINES,
        'ana enrolled in CS201-A (4 credits; 4/10)',
        'bo enrolled in CS201-A (4 credits; 4/10)',
        'dee waitlisted for CS201-A (#1)',
        'refused: missing prerequisite CS101',
        'dee enrolled in MA101-A (3 credits; 3/10)',
        'dee enrolled in CS201-B (4 credits; 7/10)',
        'ana dropped CS201-A; dee skipped (already in CS201-B for CS201; clashes with MA101-A (Mon 10–12); credit limit 10 exceeded (7 + 4))',
        'CS201-A 1/2: bo; waitlist: none',
        'registration closed',
        'refused: registration is closed',
      ],
      why: 'cy is refused before reaching the waitlist; dee was eligible when waitlisted but not when the seat frees up, so the seat stays open.',
    },
    {
      name: 'duplicates, several violations at once, leaving a waitlist',
      kind: 'failure',
      input: [
        ...SETUP,
        enroll('ana', 'CS201-A'),
        enroll('ana', 'CS201-A'),
        enroll('ana', 'CS201-B'),
        enroll('cy', 'CS101-A'),
        enroll('cy', 'CS201-B'),
        enroll('bo', 'PH101-A'),
        enroll('dee', 'PH101-A'),
        enroll('ana', 'PH101-A'),
        drop('ana', 'PH101-A'),
        drop('cy', 'CS201-A'),
        { op: 'roster', section: 'PH101-A' },
      ],
      expected: [
        ...SETUP_LINES,
        'ana enrolled in CS201-A (4 credits; 4/10)',
        'refused: ana is already in CS201-A',
        'refused: already in CS201-A for CS201',
        'cy enrolled in CS101-A (4 credits; 4/6)',
        'refused: missing prerequisite CS101; credit limit 6 exceeded (4 + 4)',
        'bo enrolled in PH101-A (3 credits; 3/10)',
        'dee waitlisted for PH101-A (#1)',
        'ana waitlisted for PH101-A (#2)',
        'ana left the waitlist for PH101-A',
        'refused: cy is not in CS201-A',
        'PH101-A 1/1: bo; waitlist: dee',
      ],
      why: 'Being enrolled in CS101 is not the same as having completed it; both of cy’s problems are reported together.',
    },
  ],
  invalid: [
    { name: 'unknown prerequisite', input: [{ op: 'course', code: 'CS201', credits: 4, prereqs: ['CS101'] }], error: 'Unknown prerequisite', why: 'Prerequisites must already exist (this also prevents cycles).' },
    { name: 'slot ending before it starts', input: [{ op: 'course', code: 'MA101', credits: 3, prereqs: [] }, { op: 'section', id: 'X', course: 'MA101', capacity: 5, day: 'Mon', start: 11, end: 9 }], error: 'Invalid time slot', why: 'Not a real interval.' },
    { name: 'unknown section', input: [...SETUP, enroll('ana', 'ZZ999')], error: 'Unknown section', why: 'No such section.' },
  ],
  edgeCases: ['Back-to-back classes (no clash).', 'Waitlist where every student is ineligible.', 'Dropping while the window is closed.', 'Credit limit reached exactly (allowed).'],
  extensions: ['Sections meeting on several days.', 'Corequisites and minimum grades.', 'Priority registration windows by year.', 'Concurrency: two students racing for the last seat (lock or compare-and-set on the section).'],
  alternatives: [
    { name: 'Fail on the first rule', tradeoff: 'Simpler; the student fixes problems one at a time.' },
    { name: 'Reserve the seat while waitlisted students confirm', tradeoff: 'Students choose; seats sit idle until they respond.' },
  ],
  tradeoffs: [
    { decision: 'Prerequisite source', chose: 'Completed courses only', gaveUp: 'Concurrent enrolment as an alternative.' },
    { decision: 'Promotion', chose: 'Automatic with re-check', gaveUp: 'Student confirmation step.' },
  ],
  hints: ['Which checks can be written as independent rules?', 'Is a student who was eligible when they joined the waitlist still eligible when a seat frees?', 'Course, Section with TimeSlot and Waitlist, Student with sections; a list of EnrollmentRules checked on enroll and on promotion.'],
  rubric: [
    { dimension: 'Rules', weak: 'Capacity only.', solid: 'Prerequisites and clashes.', strong: 'All four rules, all violations reported.' },
    { dimension: 'Waitlist', weak: 'None.', solid: 'FIFO.', strong: 'FIFO with re-validation and reported skips.' },
    { dimension: 'Extensibility', weak: 'Nested ifs.', solid: 'Helper functions.', strong: 'Rule objects in a list.' },
    { dimension: 'Model', weak: 'Course = section.', solid: 'Sections separate.', strong: 'Sections, slots, waitlists, students with credit limits.' },
  ],
  requirementChanges: [
    { change: 'Seniors register first.', impact: 'Time-based access.', response: 'A WindowRule checking the student’s year against the current phase.' },
    { change: 'Sections meet twice a week.', impact: 'Multiple slots.', response: 'Section holds a list of TimeSlots; TimeConflictRule compares all pairs.' },
  ],
  assessment: [
    { competency: 'predictive', prompt: 'A class is Mon 9–11. Can a student also take one Mon 11–13?', options: ['Yes', 'No'], answer: 0, why: 'Half-open intervals: they touch but do not overlap.' },
    { competency: 'diagnostic', prompt: 'A student got a seat by promotion and now has two sections of the same course. What was missed?', answer: 'Promotion did not re-run the rules (SameCourseRule) — eligibility was only checked when they joined the waitlist.', why: 'Re-validate on promotion.' },
  ],
};
