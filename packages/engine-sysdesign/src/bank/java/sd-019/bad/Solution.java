// Planted bug: weights are ignored: the raw active count is compared.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-019 Weighted least requests: each start goes to the lowest active/weight (first wins ties). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> raw = Json.list(in.get("backends"));
    if (raw.isEmpty()) throw new IllegalArgumentException("Give at least one backend");
    List<String> names = new ArrayList<>();
    List<Double> weights = new ArrayList<>();
    for (Object o : raw) {
      Map<String, Object> b = Json.map(o);
      String name = Json.str(b.get("name"));
      double w = Json.num(b.get("weight"));
      if (!(w > 0)) throw new IllegalArgumentException(name + ": weight must be positive");
      names.add(name);
      weights.add(w);
    }
    Map<String, Long> active = new HashMap<>();
    for (String n : names) active.put(n, 0L);
    Map<String, String> where = new HashMap<>();
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("ops"))) {
      Map<String, Object> op = Json.map(o);
      String id = Json.str(op.get("id"));
      if (Json.str(op.get("op")).equals("end")) {
        String b = where.remove(id);
        if (b == null) throw new IllegalArgumentException(id + " ended but is not running");
        active.put(b, active.get(b) - 1);
        continue;
      }
      if (where.containsKey(id)) throw new IllegalArgumentException(id + " is already running");
      int best = 0;
      for (int i = 0; i < names.size(); i++) {
        if (active.get(names.get(i)) < active.get(names.get(best))) best = i;
      }
      String chosen = names.get(best);
      active.put(chosen, active.get(chosen) + 1);
      where.put(id, chosen);
      Map<String, Object> m = new LinkedHashMap<>();
      m.put("id", id);
      m.put("backend", chosen);
      out.add(m);
    }
    return out;
  }
}
