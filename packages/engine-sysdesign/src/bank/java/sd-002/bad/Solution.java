// Planted bug: solving for time in system divides the arrival rate by the count (lambda / L instead of L / lambda).
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-002 Little's Law: L = lambda x W; given two of the three, solve the third. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Double l = given(in, "inFlight");
    Double lambda = given(in, "arrivalsPerSecond");
    Double w = given(in, "secondsInSystem");
    int count = (l == null ? 0 : 1) + (lambda == null ? 0 : 1) + (w == null ? 0 : 1);
    if (count != 2) throw new IllegalArgumentException("Give exactly two of inFlight, arrivalsPerSecond and secondsInSystem");
    for (Double v : new Double[] {l, lambda, w}) {
      if (v != null && (!(v >= 0) || Double.isInfinite(v))) throw new IllegalArgumentException("Values must be finite and not negative");
    }
    if (l == null) return result(lambda * w, lambda, w, "inFlight");
    if (w == null) {
      if (lambda == 0) throw new IllegalArgumentException("With no arrivals the time in system is undefined");
      return result(l, lambda, lambda / l, "secondsInSystem");
    }
    if (w == 0) throw new IllegalArgumentException("With zero time in system the arrival rate is undefined");
    return result(l, l / w, w, "arrivalsPerSecond");
  }

  private static Double given(Map<String, Object> in, String key) {
    Object v = in.get(key);
    return v == null ? null : Double.valueOf(Json.num(v));
  }

  private static Map<String, Object> result(double l, double lambda, double w, String solvedFor) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("inFlight", l);
    out.put("arrivalsPerSecond", lambda);
    out.put("secondsInSystem", w);
    out.put("solvedFor", solvedFor);
    return out;
  }
}
