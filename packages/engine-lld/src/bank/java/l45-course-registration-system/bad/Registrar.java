// Planted bug: a freed seat goes to the first waitlisted student without re-checking that they are still eligible.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Registrar {
  private final Map<String, Course> courses = new LinkedHashMap<>();
  private final Map<String, Section> sections = new LinkedHashMap<>();
  private final Map<String, Student> students = new LinkedHashMap<>();
  private final List<EnrollmentRule> rules = new ArrayList<>();
  private boolean open = false;

  Registrar() {
    rules.add(new PrerequisiteRule());
    rules.add(new SameCourseRule());
    rules.add(new TimeConflictRule());
    rules.add(new CreditLimitRule());
  }

  String addCourse(String code, long credits, boolean creditsWhole, List<String> prereqs) {
    if (!creditsWhole || credits < 1) throw new IllegalArgumentException("Credits must be a positive integer");
    for (String p : prereqs) if (!courses.containsKey(p)) throw new IllegalArgumentException("Unknown prerequisite " + p);
    courses.put(code, new Course(code, credits, prereqs));
    return "course " + code + " (" + credits + " credits" + (prereqs.isEmpty() ? "" : ", needs " + String.join(", ", prereqs)) + ")";
  }

  String addSection(String id, String courseCode, long capacity, boolean capacityWhole, TimeSlot slot) {
    Course c = courses.get(courseCode);
    if (c == null) throw new IllegalArgumentException("Unknown course " + courseCode);
    if (!capacityWhole || capacity < 1) throw new IllegalArgumentException("Capacity must be at least 1");
    sections.put(id, new Section(id, c, capacity, slot));
    return "section " + id + ": " + courseCode + ", " + slot.label() + ", " + capacity + " seat" + (capacity == 1 ? "" : "s");
  }

  String addStudent(String name, List<String> completed, long maxCredits) {
    students.put(name, new Student(name, completed, maxCredits));
    return "student " + name + " (completed " + (completed.isEmpty() ? "none" : String.join(", ", completed)) + "; max " + maxCredits + " credits)";
  }

  String setOpen(boolean open) {
    this.open = open;
    return "registration " + (open ? "open" : "closed");
  }

  String enroll(String name, String id) {
    Student s = student(name);
    Section sec = section(id);
    if (!open) return "refused: registration is closed";
    if (sec.roster.contains(s) || sec.waitlist.has(s)) return "refused: " + name + " is already in " + id;
    // Every rule runs, so the student sees all problems at once instead of fixing them one by one.
    List<String> reasons = check(s, sec);
    if (!reasons.isEmpty()) return "refused: " + String.join("; ", reasons);
    if (sec.full()) return name + " waitlisted for " + id + " (#" + sec.waitlist.join(s) + ")";
    sec.add(s);
    return name + " enrolled in " + id + " (" + sec.course.credits + " credits; " + s.credits() + "/" + s.maxCredits + ")";
  }

  String drop(String name, String id) {
    Student s = student(name);
    Section sec = section(id);
    if (!open) return "refused: registration is closed";
    if (sec.waitlist.leave(s)) return name + " left the waitlist for " + id;
    if (!sec.remove(s)) return "refused: " + name + " is not in " + id;
    return name + " dropped " + id + promote(sec);
  }

  String roster(String id) {
    Section sec = section(id);
    List<String> names = new ArrayList<>();
    for (Student x : sec.roster) names.add(x.name);
    return id + " " + sec.roster.size() + "/" + sec.capacity + ": " + (names.isEmpty() ? "nobody" : String.join(", ", names)) + "; waitlist: " + sec.waitlist.names();
  }

  String schedule(String name) {
    Student s = student(name);
    List<String> parts = new ArrayList<>();
    for (Section x : s.sections) parts.add(x.id + " " + x.slot.label());
    String list = parts.isEmpty() ? "nothing" : String.join(", ", parts);
    return name + ": " + list + "; " + s.credits() + "/" + s.maxCredits + " credits";
  }

  // A freed seat goes to the first waitlisted student who is still eligible: things may have changed since they joined.
  String promote(Section sec) {
    StringBuilder out = new StringBuilder();
    for (Student next = sec.waitlist.next(); next != null; next = sec.waitlist.next()) {
      List<String> reasons = new ArrayList<>();
      if (!reasons.isEmpty()) {
        out.append("; ").append(next.name).append(" skipped (").append(String.join("; ", reasons)).append(")");
        continue;
      }
      sec.add(next);
      return out + "; " + next.name + " promoted from the waitlist";
    }
    return out.toString();
  }

  List<String> check(Student s, Section sec) {
    List<String> out = new ArrayList<>();
    for (EnrollmentRule r : rules) out.addAll(r.violations(s, sec));
    return out;
  }

  Student student(String name) {
    Student s = students.get(name);
    if (s == null) throw new IllegalArgumentException("Unknown student " + name);
    return s;
  }

  Section section(String id) {
    Section s = sections.get(id);
    if (s == null) throw new IllegalArgumentException("Unknown section " + id);
    return s;
  }
}
