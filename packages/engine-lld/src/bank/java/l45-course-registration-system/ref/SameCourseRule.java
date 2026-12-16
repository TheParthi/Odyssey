import java.util.ArrayList;
import java.util.List;

public class SameCourseRule implements EnrollmentRule {
  public List<String> violations(Student s, Section sec) {
    List<String> out = new ArrayList<>();
    for (Section x : s.sections) if (x.course == sec.course && x != sec) out.add("already in " + x.id + " for " + x.course.code);
    return out;
  }
}
