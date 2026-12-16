// Planted bug: a waiter whose deadline is exactly now is timed out (<= instead of <), so a zero-timeout request never gets a free connection.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

/** sd-067 Pool waiters: an event simulation; free connections go to waiters by priority, then arrival, then id. */
public final class Solution {
  static final class Req {
    final String id;
    final Object atRaw;
    final double at;
    final double priority;
    final double hold;
    final double timeout;

    Req(Map<String, Object> m) {
      id = Json.str(m.get("id"));
      atRaw = m.get("at");
      at = Json.num(atRaw);
      priority = Json.num(m.get("priority"));
      hold = Json.num(m.get("hold"));
      timeout = Json.num(m.get("timeout"));
    }
  }

  /** A number as JS String() prints it. */
  static String fmt(double x) {
    return Json.write(x);
  }

  static int better(Req a, Req b) {
    if (a.priority != b.priority) return Double.compare(b.priority, a.priority);
    if (a.at != b.at) return Double.compare(a.at, b.at);
    return a.id.compareTo(b.id) < 0 ? -1 : 1;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double size = Json.num(in.get("size"));
    if (size != Math.rint(size) || size < 1) throw new IllegalArgumentException("Pool size must be a positive integer");
    List<Req> requests = new ArrayList<>();
    HashSet<String> ids = new HashSet<>();
    for (Object o : Json.list(in.get("requests"))) {
      Req r = new Req(Json.map(o));
      requests.add(r);
      ids.add(r.id);
    }
    if (ids.size() != requests.size()) throw new IllegalArgumentException("Request ids must be unique");
    Map<String, String> result = new HashMap<>();
    List<Req> pending = new ArrayList<>(requests);
    pending.sort((a, b) -> Double.compare(a.at, b.at));
    List<Double> releases = new ArrayList<>();
    double free = size;
    List<Req> waiting = new ArrayList<>();
    while (!pending.isEmpty() || !releases.isEmpty()) {
      double t = pending.isEmpty() ? Double.POSITIVE_INFINITY : pending.get(0).at;
      for (double r : releases) t = Math.min(t, r);
      for (int i = releases.size() - 1; i >= 0; i--) {
        if (releases.get(i) == t) {
          releases.remove(i);
          free++;
        }
      }
      while (!pending.isEmpty() && pending.get(0).at == t) waiting.add(pending.remove(0));
      List<Req> still = new ArrayList<>();
      for (Req w : waiting) {
        if (w.at + w.timeout <= t) result.put(w.id, "timeout@" + fmt(w.at + w.timeout));
        else still.add(w);
      }
      still.sort(Solution::better);
      waiting = still;
      while (free > 0 && !waiting.isEmpty()) {
        Req w = waiting.remove(0);
        free--;
        releases.add(t + w.hold);
        result.put(w.id, "granted@" + fmt(t));
      }
    }
    for (Req w : waiting) result.put(w.id, "timeout@" + fmt(w.at + w.timeout));
    List<Object> out = new ArrayList<>();
    for (Req r : requests) out.add(result.getOrDefault(r.id, "unknown"));
    return out;
  }
}
