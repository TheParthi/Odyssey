// Planted bug: keys already loaded in an earlier tick are fetched again even with the cache on.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-025 DataLoader batching: per tick, dedupe keys, skip cached ones, split into batches of maxBatchSize. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double size = Json.num(in.get("maxBatchSize"));
    if (size != Math.rint(size) || size < 1) throw new IllegalArgumentException("maxBatchSize must be a whole number ≥ 1");
    int max = (int) Math.min(size, Integer.MAX_VALUE);
    boolean cache = Json.bool(in.get("cache"));
    Set<String> known = new HashSet<>();
    List<Object> batches = new ArrayList<>();
    long requested = 0;
    for (Object t : Json.list(in.get("ticks"))) {
      List<Object> tick = Json.list(t);
      requested += tick.size();
      List<Object> pending = new ArrayList<>();
      for (Object k : tick) {
        String key = Json.str(k);
        if (!pending.contains(key)) pending.add(key);
      }
      for (int i = 0; i < pending.size(); i += max) batches.add(new ArrayList<>(pending.subList(i, Math.min(pending.size(), i + max))));
      if (cache) for (Object k : pending) known.add((String) k);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("batches", batches);
    out.put("requested", requested);
    return out;
  }
}
