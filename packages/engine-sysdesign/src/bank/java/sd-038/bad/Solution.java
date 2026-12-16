// Planted bug: the binary search finds the first event at or after the cursor, so the cursor's own event is sent again.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-038 Long-poll cursor: binary search for the first event after the cursor, return up to `limit`. */
public final class Solution {
  static int firstAfter(double[] log, double cursor) {
    int lo = 0;
    int hi = log.length;
    while (lo < hi) {
      int mid = (lo + hi) >>> 1;
      if (log[mid] < cursor) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> raw = Json.list(in.get("log"));
    double[] log = new double[raw.size()];
    for (int i = 0; i < log.length; i++) log[i] = Json.num(raw.get(i));
    for (int i = 1; i < log.length; i++) if (log[i] <= log[i - 1]) throw new IllegalArgumentException("log must be strictly increasing");
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("polls"))) {
      Map<String, Object> p = Json.map(o);
      double limit = Json.num(p.get("limit"));
      if (limit != Math.rint(limit) || limit < 1) throw new IllegalArgumentException("limit must be a whole number ≥ 1");
      double cursor = Json.num(p.get("cursor"));
      int from = firstAfter(log, cursor);
      List<Object> events = new ArrayList<>();
      for (int i = from; i < log.length && i - from < limit; i++) events.add(raw.get(i));
      Map<String, Object> r = new LinkedHashMap<>();
      r.put("events", events);
      r.put("nextCursor", events.isEmpty() ? p.get("cursor") : events.get(events.size() - 1));
      r.put("wouldWait", events.isEmpty());
      out.add(r);
    }
    return out;
  }
}
