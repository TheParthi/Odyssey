// Planted bug: the commit jumps to one past the highest finished offset instead of the end of the contiguous prefix.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;

/** sd-041 Contiguous offset commits: commit only the finished prefix of each partition, every N completions. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double every = Json.num(in.get("commitEvery"));
    if (every != Math.rint(every) || every < 1) throw new IllegalArgumentException("commitEvery must be ≥ 1");
    TreeMap<String, Double> committed = new TreeMap<>();
    Map<String, Set<Double>> done = new LinkedHashMap<>();
    for (Map.Entry<String, Object> e : Json.map(in.get("committed")).entrySet()) {
      committed.put(e.getKey(), Json.num(e.getValue()));
      done.put(e.getKey(), new HashSet<>());
    }
    List<Object> commits = new ArrayList<>();
    List<Object> processed = Json.list(in.get("processed"));
    for (int i = 0; i < processed.size(); i++) {
      Map<String, Object> e = Json.map(processed.get(i));
      String partition = Json.str(e.get("partition"));
      Set<Double> set = done.get(partition);
      Double base = committed.get(partition);
      if (set == null || base == null) throw new IllegalArgumentException("Unknown partition " + partition);
      double offset = Json.num(e.get("offset"));
      if (offset >= base) set.add(offset);
      if ((i + 1) % every != 0) continue;
      for (Map.Entry<String, Double> c : committed.entrySet()) {
        double next = c.getValue();
        Set<Double> s = done.get(c.getKey());
        if (!s.isEmpty()) {
          next = java.util.Collections.max(s) + 1;
          s.clear();
        }
        if (next != c.getValue()) {
          c.setValue(next);
          Map<String, Object> commit = new LinkedHashMap<>();
          commit.put("at", (long) i);
          commit.put("partition", c.getKey());
          commit.put("offset", next);
          commits.add(commit);
        }
      }
    }
    long would = 0;
    for (Set<Double> s : done.values()) would += s.size();
    Map<String, Object> fin = new LinkedHashMap<>();
    for (Map.Entry<String, Double> c : committed.entrySet()) fin.put(c.getKey(), c.getValue());
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("commits", commits);
    out.put("final", fin);
    out.put("wouldReprocess", would);
    return out;
  }
}
