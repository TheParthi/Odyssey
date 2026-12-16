// Planted bug: matched rules are reported 1-based.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-131 Ordered feature-flag rules: the first rule whose condition matches decides; a rollout rule that misses falls through. */
public final class Solution {
  private static long fnv1a(String s) {
    long h = 0x811c9dc5L;
    for (int i = 0; i < s.length(); i++) {
      h ^= s.charAt(i);
      h = (h * 0x01000193L) & 0xffffffffL;
    }
    return h;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> rules = new ArrayList<>();
    for (Object raw : Json.list(in.get("rules"))) {
      Map<String, Object> r = Json.map(raw);
      if (r.containsKey("rollout")) {
        double p = Json.num(r.get("rollout"));
        if (!(p >= 0 && p <= 100)) throw new IllegalArgumentException("Rollout must be 0–100");
      }
      rules.add(r);
    }
    String flag = Json.str(in.get("flag"));
    String fallback = Json.str(in.get("fallback"));
    List<Object> out = new ArrayList<>();
    for (Object rawUser : Json.list(in.get("users"))) {
      Map<String, Object> u = Json.map(rawUser);
      String id = Json.str(u.get("id"));
      Map<String, Object> attrs = Json.map(u.get("attrs"));
      String result = null;
      for (int i = 0; i < rules.size() && result == null; i++) {
        Map<String, Object> r = rules.get(i);
        if (r.get("when") != null) {
          Map<String, Object> when = Json.map(r.get("when"));
          Object value = attrs.get(Json.str(when.get("attr")));
          if (value == null || !Json.list(when.get("in")).contains(value)) continue;
        }
        if (r.containsKey("serve")) result = Json.str(r.get("serve")) + " (rule " + (i + 1) + ")";
        else if (fnv1a(flag + ":" + id) % 100 < Json.num(r.get("rollout"))) result = "on (rule " + (i + 1) + ")";
      }
      out.add(result != null ? result : fallback + " (default)");
    }
    return out;
  }
}
