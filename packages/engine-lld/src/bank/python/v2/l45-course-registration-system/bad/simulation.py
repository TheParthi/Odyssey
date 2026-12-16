# Planted bug: the clash check compares only each section's first meeting, so a clash on the second weekly slot is missed.
# Course Registration System (lld-45): the reference design in Python.
# Enrollment rules are separate objects; every rule runs so all problems are reported together.
from abc import ABC, abstractmethod


def is_int(n):
    return isinstance(n, (int, float)) and not isinstance(n, bool) and float(n).is_integer()


class Course:
    def __init__(self, code, credits, prereqs):
        self.code = code
        self.credits = credits
        self.prereqs = prereqs

    def missing(self, completed):
        return [p for p in self.prereqs if p not in completed]


class TimeSlot:
    def __init__(self, day, start, end):
        if not is_int(start) or not is_int(end) or start < 0 or end > 24 or start >= end:
            raise ValueError("Invalid time slot")
        self.day = day
        self.start = start
        self.end = end

    def overlaps(self, o):
        """Half-open intervals: a class ending at 11 does not clash with one starting at 11."""
        return self.day == o.day and self.start < o.end and o.start < self.end

    def label(self):
        return f"{self.day} {self.start}–{self.end}"


class Student:
    def __init__(self, name, completed, max_credits):
        self.name = name
        self.max_credits = max_credits
        self.sections = []
        self.completed = set(completed)

    def credits(self):
        return sum(x.course.credits for x in self.sections)


class Waitlist:
    def __init__(self):
        self.queue = []

    def join(self, s):
        self.queue.append(s)
        return len(self.queue)

    def has(self, s):
        return s in self.queue

    def leave(self, s):
        if s not in self.queue:
            return False
        self.queue.remove(s)
        return True

    def next(self):
        return self.queue.pop(0) if self.queue else None

    def names(self):
        return "none" if not self.queue else ", ".join(s.name for s in self.queue)


class Section:
    def __init__(self, id, course, capacity, slots):
        for i in range(len(slots)):
            for j in range(i + 1, len(slots)):
                if slots[i].overlaps(slots[j]):
                    raise ValueError("Section slots overlap")
        self.id = id
        self.course = course
        self.capacity = capacity
        self.slots = slots
        self.roster = []
        self.waitlist = Waitlist()

    def clashes(self, other):
        """True when any meeting of this section overlaps any meeting of the other."""
        return self.slots[0].overlaps(other.slots[0])

    def label(self):
        return " & ".join(x.label() for x in self.slots)

    def full(self):
        return len(self.roster) >= self.capacity

    def add(self, s):
        self.roster.append(s)
        s.sections.append(self)

    def remove(self, s):
        if s not in self.roster:
            return False
        self.roster.remove(s)
        s.sections.remove(self)
        return True


class EnrollmentRule(ABC):
    @abstractmethod
    def violations(self, s, sec): ...


class PrerequisiteRule(EnrollmentRule):
    def violations(self, s, sec):
        miss = sec.course.missing(s.completed)
        return [] if not miss else [f"missing prerequisite {', '.join(miss)}"]


class SameCourseRule(EnrollmentRule):
    def violations(self, s, sec):
        return [f"already in {x.id} for {x.course.code}" for x in s.sections if x.course is sec.course and x is not sec]


class TimeConflictRule(EnrollmentRule):
    def violations(self, s, sec):
        return [f"clashes with {x.id} ({x.label()})" for x in s.sections if x.clashes(sec)]


class CreditLimitRule(EnrollmentRule):
    def violations(self, s, sec):
        now = s.credits()
        if now + sec.course.credits > s.max_credits:
            return [f"credit limit {s.max_credits} exceeded ({now} + {sec.course.credits})"]
        return []


class Registrar:
    def __init__(self):
        self.courses = {}
        self.sections = {}
        self.students = {}
        self.rules = [PrerequisiteRule(), SameCourseRule(), TimeConflictRule(), CreditLimitRule()]
        self.open = False

    def add_course(self, code, credits, prereqs):
        if not is_int(credits) or credits < 1:
            raise ValueError("Credits must be a positive integer")
        for p in prereqs:
            if p not in self.courses:
                raise ValueError(f"Unknown prerequisite {p}")
        self.courses[code] = Course(code, credits, prereqs)
        needs = "" if not prereqs else f", needs {', '.join(prereqs)}"
        return f"course {code} ({credits} credits{needs})"

    def add_section(self, id, course_code, capacity, slots):
        c = self.courses.get(course_code)
        if c is None:
            raise ValueError(f"Unknown course {course_code}")
        if not is_int(capacity) or capacity < 1:
            raise ValueError("Capacity must be at least 1")
        sec = Section(id, c, capacity, slots)
        self.sections[id] = sec
        return f"section {id}: {course_code}, {sec.label()}, {capacity} seat{'' if capacity == 1 else 's'}"

    def add_student(self, name, completed, max_credits):
        self.students[name] = Student(name, completed, max_credits)
        done = "none" if not completed else ", ".join(completed)
        return f"student {name} (completed {done}; max {max_credits} credits)"

    def set_open(self, open):
        self.open = open
        return f"registration {'open' if open else 'closed'}"

    def enroll(self, name, id):
        s = self.student(name)
        sec = self.section(id)
        if not self.open:
            return "refused: registration is closed"
        if s in sec.roster or sec.waitlist.has(s):
            return f"refused: {name} is already in {id}"
        # Every rule runs, so the student sees all problems at once instead of fixing them one by one.
        reasons = self.check(s, sec)
        if reasons:
            return f"refused: {'; '.join(reasons)}"
        if sec.full():
            return f"{name} waitlisted for {id} (#{sec.waitlist.join(s)})"
        sec.add(s)
        return f"{name} enrolled in {id} ({sec.course.credits} credits; {s.credits()}/{s.max_credits})"

    def drop(self, name, id):
        s = self.student(name)
        sec = self.section(id)
        if not self.open:
            return "refused: registration is closed"
        if sec.waitlist.leave(s):
            return f"{name} left the waitlist for {id}"
        if not sec.remove(s):
            return f"refused: {name} is not in {id}"
        return f"{name} dropped {id}{self.promote(sec)}"

    def roster(self, id):
        sec = self.section(id)
        who = "nobody" if not sec.roster else ", ".join(x.name for x in sec.roster)
        return f"{id} {len(sec.roster)}/{sec.capacity}: {who}; waitlist: {sec.waitlist.names()}"

    def schedule(self, name):
        s = self.student(name)
        lst = "nothing" if not s.sections else ", ".join(f"{x.id} {x.label()}" for x in s.sections)
        return f"{name}: {lst}; {s.credits()}/{s.max_credits} credits"

    def promote(self, sec):
        """A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined."""
        out = ""
        nxt = sec.waitlist.next()
        while nxt is not None:
            reasons = self.check(nxt, sec)
            if reasons:
                out += f"; {nxt.name} skipped ({'; '.join(reasons)})"
                nxt = sec.waitlist.next()
                continue
            sec.add(nxt)
            return f"{out}; {nxt.name} promoted from the waitlist"
        return out

    def check(self, s, sec):
        return [v for r in self.rules for v in r.violations(s, sec)]

    def student(self, name):
        s = self.students.get(name)
        if s is None:
            raise ValueError(f"Unknown student {name}")
        return s

    def section(self, id):
        s = self.sections.get(id)
        if s is None:
            raise ValueError(f"Unknown section {id}")
        return s


def simulate(script):
    r = Registrar()
    out = []
    for o in script:
        op = o["op"]
        if op == "course":
            out.append(r.add_course(o["code"], o.get("credits"), o["prereqs"]))
        elif op == "section":
            slots = [TimeSlot(o.get("day"), o.get("start"), o.get("end"))]
            also = o.get("also")
            if also is not None:
                slots.append(TimeSlot(also.get("day"), also.get("start"), also.get("end")))
            out.append(r.add_section(o["id"], o["course"], o.get("capacity"), slots))
        elif op == "student":
            out.append(r.add_student(o["name"], o["completed"], o.get("maxCredits")))
        elif op == "open":
            out.append(r.set_open(True))
        elif op == "close":
            out.append(r.set_open(False))
        elif op == "enroll":
            out.append(r.enroll(o["student"], o["section"]))
        elif op == "drop":
            out.append(r.drop(o["student"], o["section"]))
        elif op == "roster":
            out.append(r.roster(o["section"]))
        elif op == "schedule":
            out.append(r.schedule(o["student"]))
        else:
            raise ValueError(f"Unknown operation {op}")
    return out
