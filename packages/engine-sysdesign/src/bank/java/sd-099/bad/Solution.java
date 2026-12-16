// Planted bug: the backoff delay is never capped at maxDelay.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-099 Outbox retries: capped exponential backoff, then the dead-letter queue after maxAttempts. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object maRaw = in.get("maxAttempts");
    boolean whole = maRaw instanceof Long || (maRaw instanceof Double && !Double.isInfinite((Double) maRaw) && (Double) maRaw == Math.rint((Double) maRaw));
    if (!whole || Json.num(maRaw) < 1) throw new IllegalArgumentException("maxAttempts must be a positive integer");
    long maxAttempts = Json.lng(maRaw);
    double base = Json.num(in.get("base"));
    double maxDelay = Json.num(in.get("maxDelay"));
    if (!(base > 0) || maxDelay < base) throw new IllegalArgumentException("Need 0 < base ≤ maxDelay");
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      List<Object> results = Json.list(e.get("results"));
      double t = Json.num(e.get("at"));
      for (int attempt = 1; ; attempt++) {
        boolean ok = attempt - 1 >= results.size() || "ok".equals(results.get(attempt - 1));
        if (ok) {
          out.add("published@" + js(t) + " after " + attempt);
          break;
        }
        if (attempt == maxAttempts) {
          out.add("dead-letter@" + js(t) + " after " + attempt);
          break;
        }
        t += base * Math.pow(2, attempt - 1);
      }
    }
    return out;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
