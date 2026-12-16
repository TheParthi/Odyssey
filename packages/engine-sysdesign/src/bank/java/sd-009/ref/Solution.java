import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-009 Session guarantees: find reads that break read-your-writes or monotonic reads. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Long> wrote = new HashMap<>();
    Map<String, Long> read = new HashMap<>();
    List<Object> violations = new ArrayList<>();
    List<Object> history = Json.list(input);
    for (int index = 0; index < history.size(); index++) {
      Map<String, Object> op = Json.map(history.get(index));
      Object v = op.get("version");
      boolean whole = v instanceof Long || (v instanceof Double && !Double.isInfinite((Double) v) && (Double) v == Math.rint((Double) v));
      if (!whole || Json.num(v) < 0) throw new IllegalArgumentException("Operation " + index + ": version must be a whole number ≥ 0");
      long version = Json.lng(v);
      String session = Json.str(op.get("session"));
      String key = Json.str(op.get("key"));
      String slot = session + "\u0000" + key;
      if (Json.str(op.get("type")).equals("write")) {
        wrote.put(slot, Math.max(wrote.getOrDefault(slot, 0L), version));
        continue;
      }
      long mustSeeOwn = wrote.getOrDefault(slot, 0L);
      long mustNotGoBack = read.getOrDefault(slot, 0L);
      if (version < mustSeeOwn) violations.add(violation(index, session, key, "read-your-writes", version, mustSeeOwn));
      if (version < mustNotGoBack) violations.add(violation(index, session, key, "monotonic-reads", version, mustNotGoBack));
      read.put(slot, Math.max(mustNotGoBack, version));
    }
    return violations;
  }

  private static Map<String, Object> violation(long index, String session, String key, String rule, long saw, long required) {
    Map<String, Object> v = new LinkedHashMap<>();
    v.put("index", index);
    v.put("session", session);
    v.put("key", key);
    v.put("rule", rule);
    v.put("saw", saw);
    v.put("required", required);
    return v;
  }
}
