// Planted bug: an alias target is not normalised (case and trailing dot kept).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-010 CNAME chains: follow aliases to an address, stopping on a loop, a missing name or too many hops. */
public final class Solution {
  /** DNS names compare case-insensitively, and "example.com." equals "example.com". */
  static String normalise(String name) {
    String n = name.trim().toLowerCase();
    return n.endsWith(".") ? n.substring(0, n.length() - 1) : n;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object hops = in.get("maxHops");
    boolean whole = hops instanceof Long || (hops instanceof Double && !Double.isInfinite((Double) hops) && (Double) hops == Math.rint((Double) hops));
    if (!whole || Json.num(hops) < 0) throw new IllegalArgumentException("maxHops must be a whole number ≥ 0");
    long maxHops = Json.lng(hops);
    Map<String, Map<String, Object>> table = new HashMap<>();
    for (Object o : Json.list(in.get("records"))) {
      Map<String, Object> r = Json.map(o);
      String key = normalise(Json.str(r.get("name")));
      if (table.containsKey(key)) throw new IllegalArgumentException(key + " has more than one record; a CNAME must be the only record for its name");
      table.put(key, r);
    }
    List<Object> chain = new ArrayList<>();
    Set<String> seen = new HashSet<>();
    String name = normalise(Json.str(in.get("query")));
    while (true) {
      if (seen.contains(name)) {
        chain.add(name);
        return resolution(chain, null, "loop");
      }
      seen.add(name);
      chain.add(name);
      Map<String, Object> record = table.get(name);
      if (record == null) return resolution(chain, null, "missing");
      if (Json.str(record.get("type")).equals("A")) return resolution(chain, Json.str(record.get("address")), null);
      if (chain.size() > maxHops) return resolution(chain, null, "too-many-hops");
      name = Json.str(record.get("target"));
    }
  }

  private static Map<String, Object> resolution(List<Object> chain, String address, String error) {
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("chain", chain);
    out.put("address", address);
    out.put("error", error);
    return out;
  }
}
