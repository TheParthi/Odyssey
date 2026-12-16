import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class Member {
  private final String id;
  final List<String> skills;
  final boolean premium;
  private final Map<String, Set<String>> endorsements = new LinkedHashMap<>();

  Member(String id, List<String> skills, boolean premium) {
    this.id = id;
    this.skills = skills;
    this.premium = premium;
    for (String s : skills) endorsements.put(s, new LinkedHashSet<String>());
  }

  // Returns the new count, or -1 if this endorser already endorsed the skill.
  long endorse(String skill, String by) {
    Set<String> set = endorsements.get(skill);
    if (set == null || set.contains(by)) return -1;
    set.add(by);
    return set.size();
  }

  boolean endorsedBy(String skill, String by) {
    Set<String> set = endorsements.get(skill);
    return set != null && set.contains(by);
  }

  String skillLine() {
    if (skills.isEmpty()) return "no skills";
    StringBuilder b = new StringBuilder();
    for (int i = 0; i < skills.size(); i++) {
      String s = skills.get(i);
      Set<String> set = endorsements.get(s);
      if (i > 0) b.append(", ");
      b.append(s).append(' ').append(set == null ? 0 : set.size());
    }
    return b.toString();
  }
}
