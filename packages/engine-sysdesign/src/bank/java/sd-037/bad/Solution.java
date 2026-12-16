// Planted bug: only the arriving change is checked: buffered successors are not drained once the gap fills.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-037 Ordered CDC: buffer changes until the next LSN arrives, apply in LSN order, ignore duplicates. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> table = new LinkedHashMap<>();
    TreeMap<Long, Map<String, Object>> buffer = new TreeMap<>();
    List<Object> applied = new ArrayList<>();
    long next = Json.lng(in.get("startLsn"));
    for (Object o : Json.list(in.get("arrivals"))) {
      Map<String, Object> c = Json.map(o);
      double raw = Json.num(c.get("lsn"));
      if (raw != Math.rint(raw) || Double.isInfinite(raw)) throw new IllegalArgumentException("lsn must be a whole number");
      long lsn = (long) raw;
      if (lsn < next || buffer.containsKey(lsn)) continue;
      buffer.put(lsn, c);
      Map<String, Object> ready = buffer.get(next);
      if (ready != null) {
        String key = Json.str(ready.get("key"));
        if (Json.str(ready.get("op")).equals("upsert")) table.put(key, Json.str(ready.get("value")));
        else table.remove(key);
        applied.add(next);
        buffer.remove(next);
        next++;
        ready = buffer.get(next);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("table", table);
    out.put("appliedOrder", applied);
    out.put("nextLsn", next);
    out.put("buffered", new ArrayList<Object>(buffer.keySet()));
    return out;
  }
}
