// Planted bug: inherited roles are ignored; only a role's own permissions count.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-148 Effective RBAC permissions: OR the role masks (with inheritance), clear the user's denies, then check the request. */
public final class Solution {
  private static final String[] NAMES = {"READ", "WRITE", "DELETE", "ADMIN"};
  private final Map<String, Object> roles;
  private final Map<String, Long> done = new HashMap<>();

  private Solution(Map<String, Object> roles) {
    this.roles = roles;
  }

  private static long maskOf(Object perms) {
    long m = 0;
    for (Object p : Json.list(perms)) {
      int bit = -1;
      for (int i = 0; i < NAMES.length; i++) if (NAMES[i].equals(p)) bit = i;
      if (bit < 0) throw new IllegalArgumentException("Unknown permission " + p);
      m |= 1L << bit;
    }
    return m;
  }

  private long resolve(String role, List<String> path) {
    if (path.contains(role)) throw new IllegalArgumentException("Role inheritance cycle: " + String.join(" → ", path) + (path.isEmpty() ? "" : " → ") + role);
    Long cached = done.get(role);
    if (cached != null) return cached;
    Object raw = roles.get(role);
    if (raw == null) throw new IllegalArgumentException("Unknown role " + role);
    Map<String, Object> r = Json.map(raw);
    long m = maskOf(r.get("perms"));
    List<String> next = new ArrayList<>(path);
    next.add(role);
    for (Object parent : Json.list(r.get("inherits"))) resolve(Json.str(parent), next);
    done.put(role, m);
    return m;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Solution s = new Solution(Json.map(in.get("roles")));
    Map<String, Object> user = Json.map(in.get("user"));
    long granted = 0;
    for (Object role : Json.list(user.get("roles"))) granted |= s.resolve(Json.str(role), new ArrayList<String>());
    long mask = granted & ~maskOf(user.get("deny"));
    long needed = maskOf(in.get("request"));
    List<Object> names = new ArrayList<>();
    for (int i = 0; i < NAMES.length; i++) if ((mask & (1L << i)) != 0) names.add(NAMES[i]);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("mask", mask);
    out.put("names", names);
    out.put("allowed", (mask & needed) == needed);
    return out;
  }
}
