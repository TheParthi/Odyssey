import java.util.ArrayList;
import java.util.List;

public class Waitlist {
  private final List<Student> queue = new ArrayList<>();

  long join(Student s) {
    queue.add(s);
    return queue.size();
  }

  boolean has(Student s) {
    return queue.contains(s);
  }

  boolean leave(Student s) {
    return queue.remove(s);
  }

  /** The first student in line, removed from the line; null when nobody waits. */
  Student next() {
    return queue.isEmpty() ? null : queue.remove(0);
  }

  String names() {
    if (queue.isEmpty()) return "none";
    List<String> n = new ArrayList<>();
    for (Student s : queue) n.add(s.name);
    return String.join(", ", n);
  }
}
