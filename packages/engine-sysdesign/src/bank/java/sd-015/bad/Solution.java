// Planted bug: prefixes match as raw strings, not whole path segments (/api matches /apix).
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-015 Reverse proxy routes: the host's own routes (else '*'), longest segment-matching prefix wins. */
public final class Solution {
  static boolean prefixMatches(String prefix, String path) {
    if (prefix.equals("/")) return true;
    return path.startsWith(prefix);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> routes = Json.list(in.get("routes"));
    Map<String, Object> request = Json.map(in.get("request"));
    String host = Json.str(request.get("host"));
    String path = Json.str(request.get("path"));
    boolean exact = false;
    for (Object o : routes) {
      String prefix = Json.str(Json.map(o).get("prefix"));
      if (!prefix.startsWith("/") || (prefix.length() > 1 && prefix.endsWith("/"))) throw new IllegalArgumentException("Bad prefix " + prefix + ": must start with / and not end with / (except \"/\")");
    }
    for (Object o : routes) if (Json.str(Json.map(o).get("host")).equals(host)) exact = true;
    int best = -1;
    for (int i = 0; i < routes.size(); i++) {
      Map<String, Object> r = Json.map(routes.get(i));
      String h = Json.str(r.get("host"));
      String prefix = Json.str(r.get("prefix"));
      boolean hostOk = exact ? h.equals(host) : h.equals("*");
      if (!hostOk || !prefixMatches(prefix, path)) continue;
      if (best < 0 || prefix.length() > Json.str(Json.map(routes.get(best)).get("prefix")).length()) best = i;
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("upstream", best < 0 ? null : Json.str(Json.map(routes.get(best)).get("upstream")));
    out.put("route", best < 0 ? null : Long.valueOf(best));
    return out;
  }
}
