// Planted bug: the label dropped is the one that leaves the most series, not the fewest.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** sd-140 Label cardinality budget: greedily drop the label whose removal leaves the fewest series until under budget. */
public final class Solution {
  private final List<Map<String, Object>> samples = new ArrayList<>();

  private int series(List<String> labels) {
    Set<String> distinct = new HashSet<>();
    for (Map<String, Object> s : samples) {
      StringBuilder b = new StringBuilder();
      for (int i = 0; i < labels.size(); i++) {
        if (i > 0) b.append(',');
        Object v = s.get(labels.get(i));
        b.append(labels.get(i)).append('=').append(v == null ? "" : Json.str(v));
      }
      distinct.add(b.toString());
    }
    return distinct.size();
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object budgetRaw = in.get("budget");
    boolean whole = budgetRaw instanceof Long || (budgetRaw instanceof Double && !Double.isInfinite((Double) budgetRaw) && (Double) budgetRaw == Math.rint((Double) budgetRaw));
    if (!whole || Json.num(budgetRaw) < 1) throw new IllegalArgumentException("Budget must be a positive integer");
    long budget = Json.lng(budgetRaw);
    Solution c = new Solution();
    Set<String> labels = new TreeSet<>();
    for (Object raw : Json.list(in.get("samples"))) {
      Map<String, Object> s = Json.map(raw);
      c.samples.add(s);
      labels.addAll(s.keySet());
    }
    List<String> kept = new ArrayList<>(labels);
    int before = c.series(kept);
    List<Object> dropped = new ArrayList<>();
    int now = before;
    while (now > budget && !kept.isEmpty()) {
      String best = kept.get(0);
      int bestCount = Integer.MAX_VALUE;
      for (String l : kept) {
        List<String> rest = new ArrayList<>(kept);
        rest.remove(l);
        int count = c.series(rest);
        if (bestCount == Integer.MAX_VALUE || count > bestCount) {
          best = l;
          bestCount = count;
        }
      }
      kept.remove(best);
      dropped.add(best);
      now = bestCount;
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("before", (long) before);
    out.put("after", (long) now);
    out.put("dropped", dropped);
    return out;
  }
}
