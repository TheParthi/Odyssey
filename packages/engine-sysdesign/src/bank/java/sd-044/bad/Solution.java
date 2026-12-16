// Planted bug: an event with the same version as the cache is applied again (< instead of <=).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-044 Versioned invalidation: apply an event only when newer than the cached version; invalidation leaves a tombstone. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> cache = new LinkedHashMap<>();
    List<Object> applied = new ArrayList<>();
    List<Object> events = Json.list(input);
    for (int i = 0; i < events.size(); i++) {
      Map<String, Object> e = Json.map(events.get(i));
      double version = Json.num(e.get("version"));
      if (version != Math.rint(version) || version < 0) throw new IllegalArgumentException("Event " + i + ": version must be a whole number ≥ 0");
      String key = Json.str(e.get("key"));
      Object current = cache.get(key);
      if (current != null && version < Json.num(Json.map(current).get("version"))) {
        applied.add(false);
        continue;
      }
      Map<String, Object> entry = new LinkedHashMap<>();
      entry.put("value", Json.str(e.get("type")).equals("set") ? Json.str(e.get("value")) : null);
      entry.put("version", e.get("version"));
      cache.put(key, entry);
      applied.add(true);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("applied", applied);
    out.put("cache", cache);
    return out;
  }
}
