// Planted bug: the median bucket needs strictly more than half the observations (> instead of >=).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-136 Aggregate cumulative histograms: add bucket counts across instances (same bounds), derive per-bucket counts and the median bucket. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> instances = Json.list(in.get("instances"));
    if (instances.isEmpty()) throw new IllegalArgumentException("At least one instance is needed");
    List<Object> first = Json.list(instances.get(0));
    int n = first.size();
    double[] bounds = new double[n];
    for (int i = 0; i < n; i++) bounds[i] = Json.num(Json.map(first.get(i)).get("le"));
    if (n == 0 || bounds[n - 1] != Double.POSITIVE_INFINITY) throw new IllegalArgumentException("The last bucket must be le = +Inf");
    double[] sums = new double[n];
    for (int k = 0; k < instances.size(); k++) {
      List<Object> inst = Json.list(instances.get(k));
      boolean same = inst.size() == n;
      for (int i = 0; same && i < n; i++) if (Json.num(Json.map(inst.get(i)).get("le")) != bounds[i]) same = false;
      if (!same) throw new IllegalArgumentException("Instance " + k + " has different bucket boundaries");
      double prev = 0;
      for (int i = 0; i < n; i++) {
        double count = Json.num(Json.map(inst.get(i)).get("count"));
        if (i > 0 && count < prev) throw new IllegalArgumentException("Instance " + k + ": buckets must be cumulative");
        prev = count;
        sums[i] += count;
      }
    }
    double total = sums[n - 1];
    List<Object> cumulative = new ArrayList<>();
    List<Object> perBucket = new ArrayList<>();
    double p50 = Double.POSITIVE_INFINITY;
    boolean found = false;
    for (int i = 0; i < n; i++) {
      Map<String, Object> b = new LinkedHashMap<>();
      b.put("le", bounds[i]);
      b.put("count", sums[i]);
      cumulative.add(b);
      perBucket.add(sums[i] - (i == 0 ? 0 : sums[i - 1]));
      if (!found && sums[i] > total / 2) {
        found = true;
        p50 = bounds[i];
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("cumulative", cumulative);
    out.put("perBucket", perBucket);
    out.put("total", total);
    out.put("p50Bucket", p50);
    return out;
  }
}
