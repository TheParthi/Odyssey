// Planted bug: alpha weights the old estimate instead of the new sample.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-018 Smoothed latency: EWMA per backend; a pick takes the lowest estimate (first wins ties). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double alpha = Json.num(in.get("alpha"));
    if (!(alpha > 0 && alpha <= 1)) throw new IllegalArgumentException("alpha must be in (0, 1]");
    List<String> backends = new ArrayList<>();
    for (Object b : Json.list(in.get("backends"))) backends.add(Json.str(b));
    if (backends.isEmpty()) throw new IllegalArgumentException("Give at least one backend");
    double initial = Json.num(in.get("initialMs"));
    Map<String, Object> estimate = new LinkedHashMap<>();
    for (String b : backends) estimate.put(b, initial);
    List<Object> picks = new ArrayList<>();
    for (Object o : Json.list(in.get("ops"))) {
      Map<String, Object> op = Json.map(o);
      if (Json.str(op.get("op")).equals("observe")) {
        String backend = Json.str(op.get("backend"));
        if (!estimate.containsKey(backend)) throw new IllegalArgumentException("Unknown backend " + backend);
        double ms = Json.num(op.get("ms"));
        if (!(ms >= 0)) throw new IllegalArgumentException("Latency must not be negative");
        double old = (Double) estimate.get(backend);
        estimate.put(backend, (1 - alpha) * ms + alpha * old);
      } else {
        String best = backends.get(0);
        for (String b : backends) if ((Double) estimate.get(b) < (Double) estimate.get(best)) best = b;
        picks.add(best);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("picks", picks);
    out.put("finalEstimates", estimate);
    return out;
  }
}
