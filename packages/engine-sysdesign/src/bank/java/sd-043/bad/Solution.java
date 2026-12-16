// Planted bug: the backoff is not capped, so it keeps doubling past cap.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-043 Webhook retries: capped exponential backoff with equal jitter, then dead-letter. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double base = Json.num(in.get("base"));
    double cap = Json.num(in.get("cap"));
    double maxAttempts = Json.num(in.get("maxAttempts"));
    if (!(base > 0) || !(cap >= base) || maxAttempts != Math.rint(maxAttempts) || maxAttempts < 1) throw new IllegalArgumentException("Need base > 0, cap ≥ base and maxAttempts ≥ 1");
    List<Object> outcomes = Json.list(in.get("outcomes"));
    List<Object> jitter = Json.list(in.get("jitter"));
    List<Object> attempts = new ArrayList<>();
    double at = Json.num(in.get("start"));
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("attempts", attempts);
    for (int n = 1; n <= maxAttempts; n++) {
      if (n - 1 >= outcomes.size()) throw new IllegalArgumentException("No outcome given for attempt " + n);
      boolean ok = Json.bool(outcomes.get(n - 1));
      Map<String, Object> a = new LinkedHashMap<>();
      a.put("n", (long) n);
      a.put("at", at);
      a.put("ok", ok);
      attempts.add(a);
      if (ok) {
        out.put("outcome", "delivered");
        return out;
      }
      if (n == maxAttempts) break;
      double j = n - 1 < jitter.size() ? Json.num(jitter.get(n - 1)) : Double.NaN;
      if (!(j >= 0 && j <= 1)) throw new IllegalArgumentException("jitter for retry " + n + " must be in [0, 1]");
      double d = base * Math.pow(2, n - 1);
      at += Math.floor(d / 2 + j * (d / 2));
    }
    out.put("outcome", "dead-lettered");
    return out;
  }
}
