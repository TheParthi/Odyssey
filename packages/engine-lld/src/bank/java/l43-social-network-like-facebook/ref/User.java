import java.util.LinkedHashSet;
import java.util.Set;

public class User {
  final String name;
  private final Set<String> blocked = new LinkedHashSet<>();

  User(String name) {
    this.name = name;
  }

  void block(String other) {
    blocked.add(other);
  }

  boolean blocks(String other) {
    return blocked.contains(other);
  }
}
