// Planted bug: a window is closed only once the watermark passes its end, not when it reaches it.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-125 Tumbling windows with a watermark: events for windows already closed (end ≤ maxT − lateness) are dropped. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double size = Json.num(in.get("size"));
    double lateness = Json.num(in.get("lateness"));
    if (!(size > 0) || lateness < 0) throw new IllegalArgumentException("size must be positive and lateness non-negative");
    Map<Double, double[]> acc = new HashMap<>();
    double maxT = Double.NEGATIVE_INFINITY;
    long dropped = 0;
    double lo = Double.POSITIVE_INFINITY;
    double hi = Double.NEGATIVE_INFINITY;
    for (Object raw : Json.list(in.get("events"))) {
      List<Object> ev = Json.list(raw);
      double t = Json.num(ev.get(0));
      double v = Json.num(ev.get(1));
      maxT = Math.max(maxT, t);
      double watermark = maxT - lateness;
      double start = Math.floor(t / size) * size;
      if (start + size < watermark) {
        dropped++;
        continue;
      }
      double[] w = acc.get(start);
      if (w == null) {
        w = new double[] {0, 0, Double.NEGATIVE_INFINITY};
        acc.put(start, w);
      }
      w[0]++;
      w[1] += v;
      w[2] = Math.max(w[2], v);
      lo = Math.min(lo, start);
      hi = Math.max(hi, start);
    }
    List<Object> windows = new ArrayList<>();
    if (!acc.isEmpty()) {
      for (double s = lo; s <= hi; s += size) {
        double[] w = acc.get(s);
        windows.add(w == null ? new ArrayList<Object>(Arrays.asList((Object) s, 0L, 0L, null)) : new ArrayList<Object>(Arrays.asList((Object) s, w[0], w[1], w[2])));
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("windows", windows);
    out.put("dropped", dropped);
    return out;
  }
}
