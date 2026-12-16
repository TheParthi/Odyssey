import java.util.LinkedHashSet;
import java.util.Set;

public class User {
  final String name;
  private final Set<String> blocked = new LinkedHashSet<>();
  private final Set<String> closeFriends = new LinkedHashSet<>();

  User(String name) {
    this.name = name;
  }

  void block(String other) {
    blocked.add(other);
  }

  boolean blocks(String other) {
    return blocked.contains(other);
  }

  void addCloseFriend(String friend) {
    closeFriends.add(friend);
  }

  boolean hasCloseFriend(String friend) {
    return closeFriends.contains(friend);
  }
}
