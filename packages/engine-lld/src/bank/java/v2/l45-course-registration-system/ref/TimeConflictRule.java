import java.util.ArrayList;
import java.util.List;

public class TimeConflictRule implements EnrollmentRule {
  public List<String> violations(Student s, Section sec) {
    List<String> out = new ArrayList<>();
    for (Section x : s.sections) if (x.clashes(sec)) out.add("clashes with " + x.id + " (" + x.label() + ")");
    return out;
  }
}
