// Planted bug: the clash check compares only each section's first meeting, so a clash on the second weekly slot is missed.
import java.util.ArrayList;
import java.util.List;

public class Section {
  final String id;
  final Course course;
  final long capacity;
  final List<TimeSlot> slots;
  final List<Student> roster = new ArrayList<>();
  final Waitlist waitlist = new Waitlist();

  Section(String id, Course course, long capacity, List<TimeSlot> slots) {
    for (int i = 0; i < slots.size(); i++)
      for (int j = i + 1; j < slots.size(); j++) if (slots.get(i).overlaps(slots.get(j))) throw new IllegalArgumentException("Section slots overlap");
    this.id = id;
    this.course = course;
    this.capacity = capacity;
    this.slots = slots;
  }

  /** True when any meeting of this section overlaps any meeting of the other. */
  boolean clashes(Section other) {
    return slots.get(0).overlaps(other.slots.get(0));
  }

  String label() {
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < slots.size(); i++) {
      if (i > 0) b.append(" & ");
      b.append(slots.get(i).label());
    }
    return b.toString();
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
