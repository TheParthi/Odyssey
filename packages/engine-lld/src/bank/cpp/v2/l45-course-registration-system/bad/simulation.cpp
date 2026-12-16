// Planted bug: the clash check compares only each section's first meeting, so a clash on the second weekly slot is missed.
// Course Registration System (lld-45): the reference design in C++.
// Enrollment rules are separate objects; every rule runs so all problems are reported together.
#include <algorithm>
#include <deque>
#include <map>
#include <memory>
#include <set>
#include <string>
#include <vector>

#include "odyssey.hpp"

using std::string;
using std::to_string;

string joinWith(const std::vector<string>& xs, const string& sep) {
  string b;
  for (size_t i = 0; i < xs.size(); i++) b += (i > 0 ? sep : "") + xs[i];
  return b;
}

class Course {
 public:
  string code;
  long long credits;
  std::vector<string> prereqs;
  std::vector<string> missing(const std::set<string>& completed) const {
    std::vector<string> out;
    for (const string& p : prereqs)
      if (!completed.count(p)) out.push_back(p);
    return out;
  }
};

class TimeSlot {
 public:
  string day;
  long long start, end;
  TimeSlot(string d, long long s, bool sWhole, long long e, bool eWhole) : day(std::move(d)), start(s), end(e) {
    if (!sWhole || !eWhole || start < 0 || end > 24 || start >= end) odyssey::refuse("Invalid time slot");
  }
  // Half-open intervals: a class ending at 11 does not clash with one starting at 11.
  bool overlaps(const TimeSlot& o) const { return day == o.day && start < o.end && o.start < end; }
  string label() const { return day + " " + to_string(start) + "–" + to_string(end); }
};

class Section;

class Student {
 public:
  string name;
  long long maxCredits;
  std::vector<Section*> sections;
  std::set<string> completed;
  Student(string n, const std::vector<string>& done, long long max) : name(std::move(n)), maxCredits(max), completed(done.begin(), done.end()) {}
  long long credits() const;
};

class Waitlist {
 public:
  long long join(Student* s) {
    queue.push_back(s);
    return static_cast<long long>(queue.size());
  }
  bool has(Student* s) const { return std::find(queue.begin(), queue.end(), s) != queue.end(); }
  bool leave(Student* s) {
    auto it = std::find(queue.begin(), queue.end(), s);
    if (it == queue.end()) return false;
    queue.erase(it);
    return true;
  }
  // The first student in line, removed from the line; nullptr when nobody waits.
  Student* next() {
    if (queue.empty()) return nullptr;
    Student* s = queue.front();
    queue.pop_front();
    return s;
  }
  string names() const {
    if (queue.empty()) return "none";
    std::vector<string> n;
    for (const Student* s : queue) n.push_back(s->name);
    return joinWith(n, ", ");
  }

 private:
  std::deque<Student*> queue;
};

class Section {
 public:
  string id;
  Course* course;
  long long capacity;
  std::vector<TimeSlot> slots;
  std::vector<Student*> roster;
  Waitlist waitlist;
  Section(string i, Course* c, long long cap, std::vector<TimeSlot> s) : id(std::move(i)), course(c), capacity(cap), slots(std::move(s)) {
    for (size_t a = 0; a < slots.size(); a++)
      for (size_t b = a + 1; b < slots.size(); b++)
        if (slots[a].overlaps(slots[b])) odyssey::refuse("Section slots overlap");
  }
  // True when any meeting of this section overlaps any meeting of the other.
  bool clashes(const Section& other) const {
    return slots[0].overlaps(other.slots[0]);
  }
  string label() const {
    string b;
    for (size_t i = 0; i < slots.size(); i++) {
      if (i > 0) b += " & ";
      b += slots[i].label();
    }
    return b;
  }
  bool full() const { return static_cast<long long>(roster.size()) >= capacity; }
  bool inRoster(Student* s) const { return std::find(roster.begin(), roster.end(), s) != roster.end(); }
  void add(Student* s) {
    roster.push_back(s);
    s->sections.push_back(this);
  }
  bool remove(Student* s) {
    auto it = std::find(roster.begin(), roster.end(), s);
    if (it == roster.end()) return false;
    roster.erase(it);
    s->sections.erase(std::find(s->sections.begin(), s->sections.end(), this));
    return true;
  }
};

long long Student::credits() const {
  long long s = 0;
  for (const Section* x : sections) s += x->course->credits;
  return s;
}

// One enrollment rule: the problems it finds, empty when the student may enroll.
class EnrollmentRule {
 public:
  virtual ~EnrollmentRule() = default;
  virtual std::vector<string> violations(const Student& s, const Section& sec) const = 0;
};

class PrerequisiteRule : public EnrollmentRule {
 public:
  std::vector<string> violations(const Student& s, const Section& sec) const override {
    std::vector<string> miss = sec.course->missing(s.completed);
    if (miss.empty()) return {};
    return {"missing prerequisite " + joinWith(miss, ", ")};
  }
};

class SameCourseRule : public EnrollmentRule {
 public:
  std::vector<string> violations(const Student& s, const Section& sec) const override {
    std::vector<string> out;
    for (const Section* x : s.sections)
      if (x->course == sec.course && x != &sec) out.push_back("already in " + x->id + " for " + x->course->code);
    return out;
  }
};

class TimeConflictRule : public EnrollmentRule {
 public:
  std::vector<string> violations(const Student& s, const Section& sec) const override {
    std::vector<string> out;
    for (const Section* x : s.sections)
      if (x->clashes(sec)) out.push_back("clashes with " + x->id + " (" + x->label() + ")");
    return out;
  }
};

class CreditLimitRule : public EnrollmentRule {
 public:
  std::vector<string> violations(const Student& s, const Section& sec) const override {
    long long now = s.credits();
    if (now + sec.course->credits > s.maxCredits)
      return {"credit limit " + to_string(s.maxCredits) + " exceeded (" + to_string(now) + " + " + to_string(sec.course->credits) + ")"};
    return {};
  }
};

class Registrar {
 public:
  Registrar() {
    rules.push_back(std::make_unique<PrerequisiteRule>());
    rules.push_back(std::make_unique<SameCourseRule>());
    rules.push_back(std::make_unique<TimeConflictRule>());
    rules.push_back(std::make_unique<CreditLimitRule>());
  }

  string addCourse(const string& code, long long credits, bool creditsWhole, const std::vector<string>& prereqs) {
    if (!creditsWhole || credits < 1) odyssey::refuse("Credits must be a positive integer");
    for (const string& p : prereqs)
      if (!courses.count(p)) odyssey::refuse("Unknown prerequisite " + p);
    courses[code] = std::make_unique<Course>(Course{code, credits, prereqs});
    return "course " + code + " (" + to_string(credits) + " credits" + (prereqs.empty() ? "" : ", needs " + joinWith(prereqs, ", ")) + ")";
  }

  string addSection(const string& id, const string& courseCode, long long capacity, bool capacityWhole, const std::vector<TimeSlot>& slots) {
    auto c = courses.find(courseCode);
    if (c == courses.end()) odyssey::refuse("Unknown course " + courseCode);
    if (!capacityWhole || capacity < 1) odyssey::refuse("Capacity must be at least 1");
    auto sec = std::make_unique<Section>(id, c->second.get(), capacity, slots);
    string label = sec->label();
    sections[id] = std::move(sec);
    return "section " + id + ": " + courseCode + ", " + label + ", " + to_string(capacity) + " seat" + (capacity == 1 ? "" : "s");
  }

  string addStudent(const string& name, const std::vector<string>& completed, long long maxCredits) {
    students[name] = std::make_unique<Student>(name, completed, maxCredits);
    return "student " + name + " (completed " + (completed.empty() ? string("none") : joinWith(completed, ", ")) + "; max " + to_string(maxCredits) + " credits)";
  }

  string setOpen(bool o) {
    open = o;
    return string("registration ") + (o ? "open" : "closed");
  }

  string enroll(const string& name, const string& id) {
    Student& s = student(name);
    Section& sec = section(id);
    if (!open) return "refused: registration is closed";
    if (sec.inRoster(&s) || sec.waitlist.has(&s)) return "refused: " + name + " is already in " + id;
    // Every rule runs, so the student sees all problems at once instead of fixing them one by one.
    std::vector<string> reasons = check(s, sec);
    if (!reasons.empty()) return "refused: " + joinWith(reasons, "; ");
    if (sec.full()) return name + " waitlisted for " + id + " (#" + to_string(sec.waitlist.join(&s)) + ")";
    sec.add(&s);
    return name + " enrolled in " + id + " (" + to_string(sec.course->credits) + " credits; " + to_string(s.credits()) + "/" + to_string(s.maxCredits) + ")";
  }

  string drop(const string& name, const string& id) {
    Student& s = student(name);
    Section& sec = section(id);
    if (!open) return "refused: registration is closed";
    if (sec.waitlist.leave(&s)) return name + " left the waitlist for " + id;
    if (!sec.remove(&s)) return "refused: " + name + " is not in " + id;
    return name + " dropped " + id + promote(sec);
  }

  string roster(const string& id) {
    Section& sec = section(id);
    std::vector<string> names;
    for (const Student* x : sec.roster) names.push_back(x->name);
    return id + " " + to_string(sec.roster.size()) + "/" + to_string(sec.capacity) + ": " + (names.empty() ? string("nobody") : joinWith(names, ", ")) + "; waitlist: " + sec.waitlist.names();
  }

  string schedule(const string& name) {
    Student& s = student(name);
    std::vector<string> parts;
    for (const Section* x : s.sections) parts.push_back(x->id + " " + x->label());
    string list = parts.empty() ? string("nothing") : joinWith(parts, ", ");
    return name + ": " + list + "; " + to_string(s.credits()) + "/" + to_string(s.maxCredits) + " credits";
  }

  // A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined.
  string promote(Section& sec) {
    string out;
    for (Student* next = sec.waitlist.next(); next != nullptr; next = sec.waitlist.next()) {
      std::vector<string> reasons = check(*next, sec);
      if (!reasons.empty()) {
        out += "; " + next->name + " skipped (" + joinWith(reasons, "; ") + ")";
        continue;
      }
      sec.add(next);
      return out + "; " + next->name + " promoted from the waitlist";
    }
    return out;
  }

  std::vector<string> check(const Student& s, const Section& sec) const {
    std::vector<string> out;
    for (const auto& r : rules) {
      std::vector<string> v = r->violations(s, sec);
      out.insert(out.end(), v.begin(), v.end());
    }
    return out;
  }

  Student& student(const string& name) {
    auto it = students.find(name);
    if (it == students.end()) odyssey::refuse("Unknown student " + name);
    return *it->second;
  }

  Section& section(const string& id) {
    auto it = sections.find(id);
    if (it == sections.end()) odyssey::refuse("Unknown section " + id);
    return *it->second;
  }

 private:
  std::map<string, std::unique_ptr<Course>> courses;
  std::map<string, std::unique_ptr<Section>> sections;
  std::map<string, std::unique_ptr<Student>> students;
  std::vector<std::unique_ptr<EnrollmentRule>> rules;
  bool open = false;
};

std::vector<string> simulate(const std::vector<odyssey::Op>& script) {
  Registrar r;
  std::vector<string> out;
  for (const odyssey::Op& o : script) {
    if (o.op == "course") out.push_back(r.addCourse(o.str("code"), o.num("credits"), o.isWhole("credits"), o.strings("prereqs")));
    else if (o.op == "section") {
      std::vector<TimeSlot> slots;
      slots.emplace_back(o.str("day"), o.num("start"), o.isWhole("start"), o.num("end"), o.isWhole("end"));
      if (o.has("also")) {
        odyssey::Op a = o.obj("also");
        slots.emplace_back(a.str("day"), a.num("start"), a.isWhole("start"), a.num("end"), a.isWhole("end"));
      }
      out.push_back(r.addSection(o.str("id"), o.str("course"), o.num("capacity"), o.isWhole("capacity"), slots));
    } else if (o.op == "student") out.push_back(r.addStudent(o.str("name"), o.strings("completed"), o.num("maxCredits")));
    else if (o.op == "open") out.push_back(r.setOpen(true));
    else if (o.op == "close") out.push_back(r.setOpen(false));
    else if (o.op == "enroll") out.push_back(r.enroll(o.str("student"), o.str("section")));
    else if (o.op == "drop") out.push_back(r.drop(o.str("student"), o.str("section")));
    else if (o.op == "roster") out.push_back(r.roster(o.str("section")));
    else if (o.op == "schedule") out.push_back(r.schedule(o.str("student")));
    else odyssey::refuse("Unknown operation " + o.op);
  }
  return out;
}
