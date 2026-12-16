// Planted bug: a counter reset is counted as a negative increase instead of a restart from zero.
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-141 Counter rate with resets: a drop in a monotonic counter means it restarted from zero, so its new value counts in full. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> samples = Json.list(in.get("samples"));
    double increase = 0;
    long resets = 0;
    for (int i = 1; i < samples.size(); i++) {
      List<Object> prev = Json.list(samples.get(i - 1));
      List<Object> cur = Json.list(samples.get(i));
      double t = Json.num(cur.get(0));
      double v = Json.num(cur.get(1));
      if (t <= Json.num(prev.get(0))) throw new IllegalArgumentException("Sample times must increase");
      double pv = Json.num(prev.get(1));
      if (v < pv) {
        resets++;
      }
      increase += v - pv;
    }
    double span = samples.isEmpty() ? 0 : Json.num(Json.list(samples.get(samples.size() - 1)).get(0)) - Json.num(Json.list(samples.get(0)).get(0));
    double rate = span == 0 ? 0 : Math.floor(increase / span * 1000 + 0.5) / 1000;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("increase", increase);
    out.put("rate", rate);
    out.put("resets", resets);
    return out;
  }
}
