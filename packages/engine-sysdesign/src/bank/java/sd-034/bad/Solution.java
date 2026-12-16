// Planted bug: after reuse is detected, the newest token in the family is still accepted (revocation not enforced).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-034 Refresh token rotation: each token works once; presenting a used one revokes the whole family. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String initial = Json.str(in.get("initial"));
    if (initial.isEmpty()) throw new IllegalArgumentException("initial token must not be empty");
    Map<String, Boolean> used = new HashMap<>();
    used.put(initial, false);
    boolean revoked = false;
    long counter = 2;
    List<Object> results = new ArrayList<>();
    for (Object o : Json.list(in.get("presented"))) {
      String t = Json.str(o);
      String r;
      if (!used.containsKey(t)) r = "rejected";
      else if (used.get(t)) {
        revoked = true;
        r = "reuse-detected";
      } else {
        used.put(t, true);
        String fresh = "r" + counter++;
        used.put(fresh, false);
        r = "issued:" + fresh;
      }
      results.add(r);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("familyRevoked", revoked);
    return out;
  }
}
