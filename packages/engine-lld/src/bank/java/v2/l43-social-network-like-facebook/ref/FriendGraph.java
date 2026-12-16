import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.Map;
import java.util.Set;

public class FriendGraph {
  private final Map<String, Set<String>> friends = new HashMap<>();
  private final Set<String> pending = new LinkedHashSet<>();

  void add(String user) {
    friends.put(user, new LinkedHashSet<>());
  }

  boolean areFriends(String a, String b) {
    Set<String> s = friends.get(a);
    return s != null && s.contains(b);
  }

  boolean hasPending(String from, String to) {
    return pending.contains(from + ">" + to);
  }

  void request(String from, String to) {
    pending.add(from + ">" + to);
  }

  // Accepting consumes the request; friendship is stored in both directions.
  boolean accept(String user, String from) {
    if (!pending.remove(from + ">" + user)) return false;
    Set<String> a = friends.get(user);
    if (a != null) a.add(from);
    Set<String> b = friends.get(from);
    if (b != null) b.add(user);
    return true;
  }

  boolean remove(String a, String b) {
    pending.remove(a + ">" + b);
    pending.remove(b + ">" + a);
    Set<String> sa = friends.get(a);
    boolean had = sa != null && sa.remove(b);
    Set<String> sb = friends.get(b);
    if (sb != null) sb.remove(a);
    return had;
  }
}
