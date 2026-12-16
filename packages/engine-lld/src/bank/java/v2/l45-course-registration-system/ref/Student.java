import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Set;

public class Student {
  final String name;
  final long maxCredits;
  final List<Section> sections = new ArrayList<>();
  final Set<String> completed;

  Student(String name, List<String> completed, long maxCredits) {
    this.name = name;
    this.maxCredits = maxCredits;
    this.completed = new LinkedHashSet<>(completed);
  }

  long credits() {
    long s = 0;
    for (Section x : sections) s += x.course.credits;
    return s;
  }
}
