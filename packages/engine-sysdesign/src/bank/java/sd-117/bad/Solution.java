// Planted bug: the first matching route wins instead of the longest, so a more specific route is ignored.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-117 Sticky strangler-fig routing: the longest matching route prefix sets the rollout percent; a user's hash bucket decides new or legacy. */
public final class Solution {
  private static long fnv1a(String s) {
    long h = 0x811c9dc5L;
    for (int i = 0; i < s.length(); i++) {
      h ^= s.charAt(i);
      h = (h * 0x01000193L) & 0xffffffffL;
    }
    return h;
  }

  private static boolean matches(String path, String prefix) {
    if (!path.startsWith(prefix)) return false;
    if (path.length() == prefix.length()) return true;
    char next = path.charAt(prefix.length());
    return next == '/' || next == '?';
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> routes = Json.map(in.get("routes"));
    for (Map.Entry<String, Object> r : routes.entrySet()) {
      double pct = Json.num(r.getValue());
      if (!(pct >= 0 && pct <= 100)) throw new IllegalArgumentException("Rollout for " + r.getKey() + " must be 0–100");
    }
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(in.get("requests"))) {
      Map<String, Object> req = Json.map(raw);
      String user = Json.str(req.get("user"));
      String path = Json.str(req.get("path"));
      String best = null;
      for (String p : routes.keySet()) if (matches(path, p) && best == null) best = p;
      double pct = best == null ? 0 : Json.num(routes.get(best));
      long bucket = fnv1a(user) % 100;
      out.add((bucket < pct ? "new" : "legacy") + " (bucket " + bucket + ")");
    }
    return out;
  }
}
