// Planted bug: the clash check compares only each section's first meeting, so a clash on the second weekly slot is missed.
// Course Registration System (lld-45): the reference design in plain JavaScript.
// v2: requirement change "Sections meet twice a week." A Section holds a list of TimeSlots; TimeConflictRule compares all pairs.
// Enrollment rules are separate objects; every rule runs so all problems are reported together.

class Course {
  constructor(code, credits, prereqs) {
    this.code = code;
    this.credits = credits;
    this.prereqs = prereqs;
  }
  missing(completed) {
    return this.prereqs.filter((p) => !completed.has(p));
  }
}

class TimeSlot {
  constructor(day, start, end) {
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || end > 24 || start >= end) throw new Error('Invalid time slot');
    this.day = day;
    this.start = start;
    this.end = end;
  }
  // Half-open intervals: a class ending at 11 does not clash with one starting at 11.
  overlaps(o) {
    return this.day === o.day && this.start < o.end && o.start < this.end;
  }
  label() {
    return `${this.day} ${this.start}–${this.end}`;
  }
}

class Student {
  constructor(name, completed, maxCredits) {
    this.name = name;
    this.maxCredits = maxCredits;
    this.sections = [];
    this.completed = new Set(completed);
  }
  credits() {
    return this.sections.reduce((s, x) => s + x.course.credits, 0);
  }
}

class Waitlist {
  constructor() {
    this.queue = [];
  }
  join(s) {
    this.queue.push(s);
    return this.queue.length;
  }
  has(s) {
    return this.queue.includes(s);
  }
  leave(s) {
    const i = this.queue.indexOf(s);
    if (i < 0) return false;
    this.queue.splice(i, 1);
    return true;
  }
  next() {
    return this.queue.shift();
  }
  names() {
    return this.queue.length === 0 ? 'none' : this.queue.map((s) => s.name).join(', ');
  }
}

class Section {
  constructor(id, course, capacity, slots) {
    for (let i = 0; i < slots.length; i++) for (let j = i + 1; j < slots.length; j++) if (slots[i].overlaps(slots[j])) throw new Error('Section slots overlap');
    this.id = id;
    this.course = course;
    this.capacity = capacity;
    this.slots = slots;
    this.roster = [];
    this.waitlist = new Waitlist();
  }
  clashes(other) {
    return this.slots[0].overlaps(other.slots[0]);
  }
  label() {
    return this.slots.map((x) => x.label()).join(' & ');
  }
  full() {
    return this.roster.length >= this.capacity;
  }
  add(s) {
    this.roster.push(s);
    s.sections.push(this);
  }
  remove(s) {
    const i = this.roster.indexOf(s);
    if (i < 0) return false;
    this.roster.splice(i, 1);
    s.sections.splice(s.sections.indexOf(this), 1);
    return true;
  }
}

class PrerequisiteRule {
  violations(s, sec) {
    const miss = sec.course.missing(s.completed);
    return miss.length === 0 ? [] : [`missing prerequisite ${miss.join(', ')}`];
  }
}

class SameCourseRule {
  violations(s, sec) {
    return s.sections.filter((x) => x.course === sec.course && x !== sec).map((x) => `already in ${x.id} for ${x.course.code}`);
  }
}

class TimeConflictRule {
  violations(s, sec) {
    return s.sections.filter((x) => x.clashes(sec)).map((x) => `clashes with ${x.id} (${x.label()})`);
  }
}

class CreditLimitRule {
  violations(s, sec) {
    const now = s.credits();
    return now + sec.course.credits > s.maxCredits ? [`credit limit ${s.maxCredits} exceeded (${now} + ${sec.course.credits})`] : [];
  }
}

class Registrar {
  constructor() {
    this.courses = new Map();
    this.sections = new Map();
    this.students = new Map();
    this.rules = [new PrerequisiteRule(), new SameCourseRule(), new TimeConflictRule(), new CreditLimitRule()];
    this.open = false;
  }

  addCourse(code, credits, prereqs) {
    if (!Number.isInteger(credits) || credits < 1) throw new Error('Credits must be a positive integer');
    for (const p of prereqs) if (!this.courses.has(p)) throw new Error(`Unknown prerequisite ${p}`);
    this.courses.set(code, new Course(code, credits, prereqs));
    return `course ${code} (${credits} credits${prereqs.length === 0 ? '' : `, needs ${prereqs.join(', ')}`})`;
  }

  addSection(id, courseCode, capacity, slots) {
    const c = this.courses.get(courseCode);
    if (c === undefined) throw new Error(`Unknown course ${courseCode}`);
    if (!Number.isInteger(capacity) || capacity < 1) throw new Error('Capacity must be at least 1');
    const sec = new Section(id, c, capacity, slots);
    this.sections.set(id, sec);
    return `section ${id}: ${courseCode}, ${sec.label()}, ${capacity} seat${capacity === 1 ? '' : 's'}`;
  }

  addStudent(name, completed, maxCredits) {
    this.students.set(name, new Student(name, completed, maxCredits));
    return `student ${name} (completed ${completed.length === 0 ? 'none' : completed.join(', ')}; max ${maxCredits} credits)`;
  }

  setOpen(open) {
    this.open = open;
    return `registration ${open ? 'open' : 'closed'}`;
  }

  enroll(name, id) {
    const s = this.student(name);
    const sec = this.section(id);
    if (!this.open) return 'refused: registration is closed';
    if (sec.roster.includes(s) || sec.waitlist.has(s)) return `refused: ${name} is already in ${id}`;
    // Every rule runs, so the student sees all problems at once instead of fixing them one by one.
    const reasons = this.check(s, sec);
    if (reasons.length > 0) return `refused: ${reasons.join('; ')}`;
    if (sec.full()) return `${name} waitlisted for ${id} (#${sec.waitlist.join(s)})`;
    sec.add(s);
    return `${name} enrolled in ${id} (${sec.course.credits} credits; ${s.credits()}/${s.maxCredits})`;
  }

  drop(name, id) {
    const s = this.student(name);
    const sec = this.section(id);
    if (!this.open) return 'refused: registration is closed';
    if (sec.waitlist.leave(s)) return `${name} left the waitlist for ${id}`;
    if (!sec.remove(s)) return `refused: ${name} is not in ${id}`;
    return `${name} dropped ${id}${this.promote(sec)}`;
  }

  roster(id) {
    const sec = this.section(id);
    return `${id} ${sec.roster.length}/${sec.capacity}: ${sec.roster.length === 0 ? 'nobody' : sec.roster.map((x) => x.name).join(', ')}; waitlist: ${sec.waitlist.names()}`;
  }

  schedule(name) {
    const s = this.student(name);
    const list = s.sections.length === 0 ? 'nothing' : s.sections.map((x) => `${x.id} ${x.label()}`).join(', ');
    return `${name}: ${list}; ${s.credits()}/${s.maxCredits} credits`;
  }

  // A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined.
  promote(sec) {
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

  check(s, sec) {
    return this.rules.flatMap((r) => r.violations(s, sec));
  }

  student(name) {
    const s = this.students.get(name);
    if (s === undefined) throw new Error(`Unknown student ${name}`);
    return s;
  }

  section(id) {
    const s = this.sections.get(id);
    if (s === undefined) throw new Error(`Unknown section ${id}`);
    return s;
  }
}

function simulate(script) {
  const r = new Registrar();
  return script.map((o) => {
    switch (o.op) {
      case 'course':
        return r.addCourse(o.code, o.credits, o.prereqs);
      case 'section':
        return r.addSection(o.id, o.course, o.capacity, [new TimeSlot(o.day, o.start, o.end), ...(o.also === undefined ? [] : [new TimeSlot(o.also.day, o.also.start, o.also.end)])]);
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
      default:
        throw new Error(`Unknown operation ${o.op}`);
    }
  });
}
