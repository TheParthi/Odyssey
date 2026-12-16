import java.util.List;

/** One enrollment rule: the problems it finds, empty when the student may enroll. */
public interface EnrollmentRule {
  List<String> violations(Student s, Section sec);
}
