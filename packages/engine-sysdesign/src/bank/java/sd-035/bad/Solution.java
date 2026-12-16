// Planted bug: a fatal failure is retried like a retryable one instead of dead-lettered at once.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-035 Retry outcomes: retry retryable failures up to maxAttempts; a fatal failure dead-letters at once. */
public final class Solution {
  static Map<String, Object> result(String id, String outcome, long used) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("id", id);
    out.put("outcome", outcome);
    out.put("attemptsUsed", used);
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double maxRaw = Json.num(in.get("maxAttempts"));
    if (maxRaw != Math.rint(maxRaw) || maxRaw < 1) throw new IllegalArgumentException("maxAttempts must be a whole number ≥ 1");
    long max = (long) maxRaw;
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("messages"))) {
      Map<String, Object> m = Json.map(o);
      String id = Json.str(m.get("id"));
      List<Object> attempts = Json.list(m.get("attempts"));
      Map<String, Object> done = null;
      for (int i = 0; i < max && done == null; i++) {
        if (i >= attempts.size()) throw new IllegalArgumentException(id + ": the scenario gives no result for attempt " + (i + 1));
        String r = Json.str(attempts.get(i));
        if (r.equals("ok")) done = result(id, i == 0 ? "succeeded" : "succeeded-after-retry", i + 1);
      }
      out.add(done != null ? done : result(id, "dead-lettered-exhausted", max));
    }
    return out;
  }
}
