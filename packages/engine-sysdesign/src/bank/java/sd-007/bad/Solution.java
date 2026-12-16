// Planted bug: reads are said to see the latest write when R + W equals N (>= instead of >).
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-007 Quorums under a partition: which side can read or write, R + W > N, and split-brain writes. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> rawGroups = Json.list(in.get("groups"));
    Set<String> seen = new HashSet<>();
    int n = 0;
    for (Object g : rawGroups) {
      for (Object m : Json.list(g)) {
        n++;
        if (!seen.add(Json.str(m))) throw new IllegalArgumentException("A replica appears in two groups");
      }
    }
    if (n == 0) throw new IllegalArgumentException("No replicas");
    Object wRaw = in.get("w");
    Object rRaw = in.get("r");
    if (!isWhole(wRaw) || !isWhole(rRaw)) throw new IllegalArgumentException("W and R must be whole numbers from 1 to N (" + n + ")");
    long w = Json.lng(wRaw);
    long r = Json.lng(rRaw);
    if (w < 1 || r < 1 || w > n || r > n) throw new IllegalArgumentException("W and R must be whole numbers from 1 to N (" + n + ")");
    List<Object> groups = new ArrayList<>();
    int writers = 0;
    for (Object g : rawGroups) {
      List<Object> members = Json.list(g);
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("members", members);
      row.put("canWrite", members.size() >= w);
      row.put("canRead", members.size() >= r);
      if (members.size() >= w) writers++;
      groups.add(row);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("n", Long.valueOf(n));
    out.put("groups", groups);
    out.put("readsSeeLatestWrite", r + w >= n);
    out.put("conflictingWritesPossible", writers >= 2);
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }
}
