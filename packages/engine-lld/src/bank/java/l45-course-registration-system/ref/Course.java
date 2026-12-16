import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class Course {
  final String code;
  final long credits;
  private final List<String> prereqs;

  Course(String code, long credits, List<String> prereqs) {
    this.code = code;
    this.credits = credits;
    this.prereqs = prereqs;
  }

  List<String> missing(Set<String> completed) {
    List<String> out = new ArrayList<>();
    for (String p : prereqs) if (!completed.contains(p)) out.add(p);
    return out;
  }
}
