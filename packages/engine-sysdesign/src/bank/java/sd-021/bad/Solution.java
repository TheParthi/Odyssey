// Planted bug: the chosen server's current weight is reset to 0 instead of having the total subtracted.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-021 Smooth weighted round robin (nginx): add weights, pick the highest current, subtract the total. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> names = new ArrayList<>();
    List<Long> weights = new ArrayList<>();
    for (Object o : Json.list(in.get("servers"))) {
      Map<String, Object> s = Json.map(o);
      String name = Json.str(s.get("name"));
      double w = Json.num(s.get("weight"));
      if (w != Math.rint(w) || w < 0) throw new IllegalArgumentException(name + ": weight must be a whole number ≥ 0");
      names.add(name);
      weights.add((long) w);
    }
    long total = 0;
    for (long w : weights) total += w;
    if (total == 0) throw new IllegalArgumentException("At least one server needs a positive weight");
    long[] current = new long[names.size()];
    Map<String, Object> counts = new LinkedHashMap<>();
    for (String n : names) counts.put(n, 0L);
    List<Object> sequence = new ArrayList<>();
    double picks = Json.num(in.get("picks"));
    for (int k = 0; k < picks; k++) {
      for (int i = 0; i < current.length; i++) current[i] += weights.get(i);
      int best = 0;
      for (int i = 0; i < current.length; i++) if (current[i] > current[best]) best = i;
      current[best] = 0;
      String name = names.get(best);
      sequence.add(name);
      counts.put(name, (Long) counts.get(name) + 1);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("sequence", sequence);
    out.put("counts", counts);
    return out;
  }
}
