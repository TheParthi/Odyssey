// Planted bug: max-age is preferred over s-maxage in a shared cache.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-013 Shared cache policy: may a shared cache store this response, for how long, and is it fresh now? */
public final class Solution {
  /** Directive name to its value, or null for a bare directive (no "="). */
  static Map<String, String> parseDirectives(String header) {
    Map<String, String> out = new LinkedHashMap<>();
    for (String part : header.split(",", -1)) {
      int eq = part.indexOf('=');
      String name = (eq < 0 ? part : part.substring(0, eq)).trim().toLowerCase();
      if (name.isEmpty()) continue;
      String value = null;
      if (eq >= 0) {
        value = part.substring(eq + 1).trim();
        if (value.startsWith("\"")) value = value.substring(1);
        if (value.endsWith("\"")) value = value.substring(0, value.length() - 1);
      }
      out.put(name, value);
    }
    return out;
  }

  static Long seconds(Map<String, String> d, String key) {
    String v = d.get(key);
    if (v == null || v.isEmpty()) return null;
    for (int i = 0; i < v.length(); i++) if (v.charAt(i) < '0' || v.charAt(i) > '9') return null;
    return Long.parseLong(v);
  }

  static Map<String, Object> decision(boolean storable, long lifetime, boolean servable, String reason) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("storable", storable);
    out.put("freshnessLifetime", lifetime);
    out.put("servableNow", servable);
    out.put("reason", reason);
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double age = Json.num(in.get("ageSeconds"));
    if (!(age >= 0)) throw new IllegalArgumentException("ageSeconds must not be negative");
    Map<String, String> d = parseDirectives(Json.str(in.get("cacheControl")));
    if (d.containsKey("no-store")) return decision(false, 0, false, "no-store forbids any cache from keeping it");
    if (d.containsKey("private")) return decision(false, 0, false, "private: only the user’s own browser may keep it, never a shared cache");
    Long sMaxAge = seconds(d, "s-maxage");
    Long maxAge = seconds(d, "max-age");
    if (Json.bool(in.get("requestHasAuthorization")) && !d.containsKey("public") && sMaxAge == null && !d.containsKey("must-revalidate")) {
      return decision(false, 0, false, "the request was authorised and the response does not say a shared cache may keep it");
    }
    long lifetime = d.containsKey("no-cache") ? 0 : maxAge != null ? maxAge : sMaxAge != null ? sMaxAge : 0;
    boolean servable = age < lifetime;
    return decision(true, lifetime, servable, servable ? "fresh" : "stale: revalidate");
  }
}
