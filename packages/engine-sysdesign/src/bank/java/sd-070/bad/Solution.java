// Planted bug: the capacity check opens a new shard when a load exactly reaches the cap (>= instead of >), so the binary search overshoots the minimum max load.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-070 Range shards: binary search the smallest max load, then cut greedily (leaving one range per remaining shard). */
public final class Solution {
  static boolean fits(double[] w, double cap, double k) {
    long used = 1;
    double sum = 0;
    for (double x : w) {
      if (sum + x >= cap) {
        used++;
        sum = x;
      } else {
        sum += x;
      }
    }
    return used <= k;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> raw = Json.list(in.get("weights"));
    double k = Json.num(in.get("shards"));
    if (k != Math.rint(k) || k < 1 || k > raw.size()) throw new IllegalArgumentException("Shard count must be between 1 and the number of ranges");
    double[] w = new double[raw.size()];
    for (int i = 0; i < w.length; i++) w[i] = Json.num(raw.get(i));
    for (double x : w) if (x < 0) throw new IllegalArgumentException("Loads must be non-negative");
    double lo = Double.NEGATIVE_INFINITY;
    double hi = 0;
    for (double x : w) {
      lo = Math.max(lo, x);
      hi += x;
    }
    while (lo < hi) {
      double mid = Math.floor((lo + hi) / 2);
      if (fits(w, mid, k)) hi = mid;
      else lo = mid + 1;
    }
    List<Object> starts = new ArrayList<>();
    List<Object> loads = new ArrayList<>();
    double sum = 0;
    for (int i = 0; i < w.length; i++) {
      boolean mustCut = w.length - i == k - starts.size();
      if (starts.isEmpty() || sum + w[i] > lo || mustCut) {
        if (!starts.isEmpty()) loads.add(sum);
        starts.add((long) i);
        sum = 0;
      }
      sum += w[i];
    }
    loads.add(sum);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("maxLoad", lo);
    out.put("starts", starts);
    out.put("loads", loads);
    return out;
  }
}
