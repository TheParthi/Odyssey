import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

// Undirected connections plus directed pending requests.
public class ConnectionGraph {
  private final Map<String, Set<String>> adj = new LinkedHashMap<>();
  private final Set<String> pending = new LinkedHashSet<>();

  void add(String id) {
    adj.put(id, new LinkedHashSet<String>());
  }

  Set<String> neighbours(String id) {
    Set<String> s = adj.get(id);
    return s == null ? new LinkedHashSet<String>() : s;
  }

  boolean connected(String a, String b) {
    return neighbours(a).contains(b);
  }

  boolean hasRequest(String from, String to) {
    return pending.contains(from + ">" + to);
  }

  void request(String from, String to) {
    pending.add(from + ">" + to);
  }

  void connect(String a, String b) {
    pending.remove(a + ">" + b);
    pending.remove(b + ">" + a);
    if (adj.containsKey(a)) adj.get(a).add(b);
    if (adj.containsKey(b)) adj.get(b).add(a);
  }

  // Breadth-first search: the first time we reach the target is the shortest path. -1 when unreachable.
  long degree(String from, String to) {
    Set<String> seen = new LinkedHashSet<>();
    seen.add(from);
    List<String> frontier = new ArrayList<>();
    frontier.add(from);
    for (long d = 1; !frontier.isEmpty(); d += 1) {
      List<String> next = new ArrayList<>();
      for (String u : frontier) {
        for (String v : neighbours(u)) {
          if (v.equals(to)) return d;
          if (!seen.contains(v)) {
            seen.add(v);
            next.add(v);
          }
        }
      }
      frontier = next;
    }
    return -1;
  }

  long mutual(String a, String b) {
    long n = 0;
    for (String x : neighbours(a)) if (connected(x, b)) n += 1;
    return n;
  }
}
