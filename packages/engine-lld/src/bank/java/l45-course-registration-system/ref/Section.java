import java.util.ArrayList;
import java.util.List;

public class Section {
  final String id;
  final Course course;
  final long capacity;
  final TimeSlot slot;
  final List<Student> roster = new ArrayList<>();
  final Waitlist waitlist = new Waitlist();

  Section(String id, Course course, long capacity, TimeSlot slot) {
    this.id = id;
    this.course = course;
    this.capacity = capacity;
    this.slot = slot;
  }

  boolean full() {
    return roster.size() >= capacity;
  }

  void add(Student s) {
    roster.add(s);
    s.sections.add(this);
  }

  boolean remove(Student s) {
    if (!roster.remove(s)) return false;
    s.sections.remove(this);
    return true;
  }
}
