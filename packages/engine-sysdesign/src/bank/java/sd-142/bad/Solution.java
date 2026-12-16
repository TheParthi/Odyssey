// Planted bug: calls within the same service are counted as edges too.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-142 Service dependency map from spans: count caller→callee calls and errors across service boundaries; spans with a missing parent are orphans. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> spans = new ArrayList<>();
    Map<String, Map<String, Object>> byId = new HashMap<>();
    for (Object raw : Json.list(in.get("spans"))) {
      Map<String, Object> s = Json.map(raw);
      String id = Json.str(s.get("id"));
      if (byId.containsKey(id)) throw new IllegalArgumentException("Duplicate span id " + id);
      byId.put(id, s);
      spans.add(s);
    }
    TreeMap<String, long[]> edges = new TreeMap<>();
    long orphans = 0;
    for (Map<String, Object> s : spans) {
      if (s.get("parent") == null) continue;
      Map<String, Object> p = byId.get(Json.str(s.get("parent")));
      if (p == null) {
        orphans++;
        continue;
      }
      String from = Json.str(p.get("service"));
      String to = Json.str(s.get("service"));
      String key = from + "->" + to;
      long[] e = edges.get(key);
      if (e == null) {
        e = new long[2];
        edges.put(key, e);
      }
      e[0]++;
      if (Boolean.TRUE.equals(s.get("error"))) e[1]++;
    }
    List<Object> list = new ArrayList<>();
    for (Map.Entry<String, long[]> e : edges.entrySet()) list.add(e.getKey() + " calls=" + e.getValue()[0] + " errors=" + e.getValue()[1]);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("edges", list);
    out.put("orphans", orphans);
    return out;
  }
}
