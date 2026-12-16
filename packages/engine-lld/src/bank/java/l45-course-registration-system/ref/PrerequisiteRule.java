import java.util.ArrayList;
import java.util.List;

public class PrerequisiteRule implements EnrollmentRule {
  public List<String> violations(Student s, Section sec) {
    List<String> miss = sec.course.missing(s.completed);
    List<String> out = new ArrayList<>();
    if (!miss.isEmpty()) out.add("missing prerequisite " + String.join(", ", miss));
    return out;
  }
}
