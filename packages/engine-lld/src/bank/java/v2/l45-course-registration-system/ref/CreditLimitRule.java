import java.util.ArrayList;
import java.util.List;

public class CreditLimitRule implements EnrollmentRule {
  public List<String> violations(Student s, Section sec) {
    long now = s.credits();
    List<String> out = new ArrayList<>();
    if (now + sec.course.credits > s.maxCredits) out.add("credit limit " + s.maxCredits + " exceeded (" + now + " + " + sec.course.credits + ")");
    return out;
  }
}
