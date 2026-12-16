// Planted bug: the event at exactly the applied LSN is re-applied instead of skipped (< instead of <=).
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-120 CDC into a materialized view: apply change events in LSN order, skipping those already reflected (idempotent replay). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    TreeMap<String, Object> view = new TreeMap<>();
    for (Object raw : Json.list(in.get("view"))) {
      List<Object> pair = Json.list(raw);
      view.put(Json.str(pair.get(0)), pair.get(1));
    }
    double applied = Json.num(in.get("appliedLsn"));
    long skipped = 0;
    double prev = Double.NEGATIVE_INFINITY;
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      double lsn = Json.num(e.get("lsn"));
      if (lsn <= prev) throw new IllegalArgumentException("Events must arrive in increasing LSN order");
      prev = lsn;
      if (lsn < applied) {
        skipped++;
        continue;
      }
      String key = Json.str(e.get("key"));
      if (Json.str(e.get("op")).equals("delete")) view.remove(key);
      else view.put(key, e.get("value") == null ? (Object) 0L : e.get("value"));
      applied = lsn;
    }
    List<Object> rows = new ArrayList<>();
    for (Map.Entry<String, Object> kv : view.entrySet()) rows.add(new ArrayList<Object>(Arrays.asList(kv.getKey(), kv.getValue())));
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("view", rows);
    out.put("appliedLsn", applied);
    out.put("skipped", skipped);
    return out;
  }
}
