// Planted bug: the pending start time is reset on every breaching sample, so the condition never "holds" long enough.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-135 Alert with a for-duration: inactive → pending when the value crosses the threshold, firing once it has held for forDuration. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double forDuration = Json.num(in.get("forDuration"));
    if (!(forDuration >= 0)) throw new IllegalArgumentException("forDuration must be ≥ 0");
    double threshold = Json.num(in.get("threshold"));
    String state = "inactive";
    double since = 0;
    double lastT = Double.NEGATIVE_INFINITY;
    List<Object> firedAt = new ArrayList<>();
    List<Object> states = new ArrayList<>();
    for (Object raw : Json.list(in.get("samples"))) {
      Map<String, Object> s = Json.map(raw);
      double t = Json.num(s.get("t"));
      double value = Json.num(s.get("value"));
      if (t <= lastT) throw new IllegalArgumentException("Samples must have increasing times");
      lastT = t;
      if (value <= threshold) state = "inactive";
      else {
        if (state.equals("inactive")) state = "pending";
        if (state.equals("pending")) since = t;
        if (state.equals("pending") && t - since >= forDuration) {
          state = "firing";
          firedAt.add(s.get("t"));
        }
      }
      states.add(state);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("states", states);
    out.put("firedAt", firedAt);
    return out;
  }
}
