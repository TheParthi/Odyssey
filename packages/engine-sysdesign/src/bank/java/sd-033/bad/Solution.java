// Planted bug: a rejected request still consumes quota on the levels below the full one (check and consume in one pass).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-033 Hierarchical quotas: a request counts against its key and every ancestor; any full level rejects it. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> nodes = Json.list(in.get("nodes"));
    Map<String, Map<String, Object>> byId = new LinkedHashMap<>();
    for (Object o : nodes) byId.put(Json.str(Json.map(o).get("id")), Json.map(o));
    if (byId.size() != nodes.size()) throw new IllegalArgumentException("Node ids must be unique");
    TreeMap<String, Long> used = new TreeMap<>();
    for (String id : byId.keySet()) used.put(id, 0L);
    List<Object> results = new ArrayList<>();
    for (Object k : Json.list(in.get("requests"))) {
      String key = Json.str(k);
      List<Map<String, Object>> chain = new ArrayList<>();
      Map<String, Object> cur = byId.get(key);
      if (cur == null) throw new IllegalArgumentException("Unknown key " + key);
      while (cur != null) {
        if (chain.contains(cur)) throw new IllegalArgumentException("Quota tree has a cycle");
        chain.add(cur);
        Object parent = cur.get("parent");
        if (parent == null) break;
        Map<String, Object> p = byId.get(Json.str(parent));
        if (p == null) throw new IllegalArgumentException("Unknown parent " + Json.str(parent));
        cur = p;
      }
      String full = null;
      for (Map<String, Object> n : chain) {
        String id = Json.str(n.get("id"));
        if (used.get(id) >= Json.num(n.get("limit"))) {
          full = id;
          break;
        }
        used.put(id, used.get(id) + 1);
      }
      if (full != null) {
        results.add("rejected:" + full);
        continue;
      }
      results.add("ok");
    }
    List<Object> usage = new ArrayList<>();
    for (Map.Entry<String, Long> e : used.entrySet()) {
      List<Object> pair = new ArrayList<>();
      pair.add(e.getKey());
      pair.add(e.getValue());
      usage.add(pair);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("usage", usage);
    return out;
  }
}
