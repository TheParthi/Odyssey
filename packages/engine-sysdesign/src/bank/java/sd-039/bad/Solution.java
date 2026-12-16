// Planted bug: equal priorities fall straight to FIFO order, skipping the earlier-due tie-break.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-039 Delayed priority queue: a poll takes the highest-priority available item, then earliest due, then FIFO. */
public final class Solution {
  static final class Item {
    final String id;
    final double priority;
    final double availableAt;
    final long seq;

    Item(String id, double priority, double availableAt, long seq) {
      this.id = id;
      this.priority = priority;
      this.availableAt = availableAt;
      this.seq = seq;
    }
  }

  static boolean before(Item a, Item b) {
    if (a.priority != b.priority) return a.priority > b.priority;
    return a.seq < b.seq;
  }

  public static Object solve(Object input) {
    List<Item> items = new ArrayList<>();
    Set<String> ids = new HashSet<>();
    List<Object> out = new ArrayList<>();
    long seq = 0;
    for (Object raw : Json.list(input)) {
      Map<String, Object> o = Json.map(raw);
      if (Json.str(o.get("op")).equals("enqueue")) {
        String id = Json.str(o.get("id"));
        if (ids.contains(id)) throw new IllegalArgumentException("Duplicate message id " + id);
        double priority = Json.num(o.get("priority"));
        if (priority != Math.rint(priority)) throw new IllegalArgumentException(id + ": priority must be a whole number");
        ids.add(id);
        items.add(new Item(id, priority, Json.num(o.get("availableAt")), seq++));
        continue;
      }
      double at = Json.num(o.get("at"));
      Item best = null;
      for (Item it : items) if (it.availableAt <= at && (best == null || before(it, best))) best = it;
      if (best != null) items.remove(best);
      out.add(best == null ? null : best.id);
    }
    return out;
  }
}
