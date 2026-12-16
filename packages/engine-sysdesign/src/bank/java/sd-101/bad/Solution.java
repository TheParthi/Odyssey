// Planted bug: the completed steps are undone in the order they ran, not in reverse.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-101 Saga with retries: each step gets maxAttempts tries; when one runs out, undo the completed steps in reverse. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> log = new ArrayList<>();
    List<String> done = new ArrayList<>();
    Map<String, Object> out = new LinkedHashMap<>();
    for (Object raw : Json.list(in.get("steps"))) {
      Map<String, Object> s = Json.map(raw);
      String name = Json.str(s.get("name"));
      Object maRaw = s.get("maxAttempts");
      boolean whole = maRaw instanceof Long || (maRaw instanceof Double && !Double.isInfinite((Double) maRaw) && (Double) maRaw == Math.rint((Double) maRaw));
      if (!whole || Json.num(maRaw) < 1) throw new IllegalArgumentException(name + ": maxAttempts must be a positive integer");
      long maxAttempts = Json.lng(maRaw);
      List<Object> results = Json.list(s.get("results"));
      boolean ok = false;
      for (int a = 1; a <= maxAttempts && !ok; a++) {
        ok = a - 1 >= results.size() || "ok".equals(results.get(a - 1));
        log.add(name + "#" + a + " " + (ok ? "ok" : "fail"));
      }
      if (!ok) {
        for (int i = 0; i < done.size(); i++) log.add("undo " + done.get(i));
        out.put("log", log);
        out.put("outcome", "compensated");
        return out;
      }
      done.add(name);
    }
    out.put("log", log);
    out.put("outcome", "committed");
    return out;
  }
}
