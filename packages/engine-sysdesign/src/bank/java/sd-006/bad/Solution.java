// Planted bug: a stage's limit ignores calls per request (raw capacity is used as the limit).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-006 Capacity bottlenecks: each stage's load, utilisation and limit; the lowest limit is the bottleneck. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> raw = Json.list(in.get("stages"));
    if (raw.isEmpty()) throw new IllegalArgumentException("Give at least one stage");
    double offered = Json.num(in.get("offeredRps"));
    if (!(offered >= 0)) throw new IllegalArgumentException("offeredRps must not be negative");
    List<Object> stages = new ArrayList<>();
    List<Object> overloaded = new ArrayList<>();
    String bottleneck = null;
    double worst = 0;
    for (Object o : raw) {
      Map<String, Object> s = Json.map(o);
      String name = Json.str(s.get("name"));
      double capacity = Json.num(s.get("capacityRps"));
      double calls = Json.num(s.get("callsPerRequest"));
      if (!(capacity > 0) || !(calls >= 0)) throw new IllegalArgumentException(name + ": capacity must be positive and calls per request not negative");
      double load = offered * calls;
      double limit = capacity;
      double utilisation = load / capacity;
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("name", name);
      row.put("loadRps", load);
      row.put("utilisation", utilisation);
      row.put("limitRps", limit);
      stages.add(row);
      if (bottleneck == null || limit < worst) {
        bottleneck = name;
        worst = limit;
      }
      if (utilisation > 1) overloaded.add(name);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("stages", stages);
    out.put("bottleneck", bottleneck);
    out.put("maxSustainableRps", worst);
    out.put("overloaded", overloaded);
    return out;
  }
}
