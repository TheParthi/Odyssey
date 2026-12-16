// Planted bug: conflicts are recorded in one direction only, so granting the second role first slips through.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/** sd-149 Separation of duty: refuse a grant that would give a user two conflicting roles. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Set<String>> conflictsOf = new HashMap<>();
    for (Object raw : Json.list(in.get("conflicts"))) {
      List<Object> pair = Json.list(raw);
      String a = Json.str(pair.get(0));
      String b = Json.str(pair.get(1));
      if (a.equals(b)) throw new IllegalArgumentException("A role cannot conflict with itself (" + a + ")");
      if (!conflictsOf.containsKey(a)) conflictsOf.put(a, new HashSet<String>());
      if (!conflictsOf.containsKey(b)) conflictsOf.put(b, new HashSet<String>());
      conflictsOf.get(a).add(b);
    }
    TreeMap<String, TreeSet<String>> held = new TreeMap<>();
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(raw);
      String user = Json.str(r.get("user"));
      String role = Json.str(r.get("role"));
      if (!held.containsKey(user)) held.put(user, new TreeSet<String>());
      TreeSet<String> roles = held.get(user);
      String res;
      if (Json.str(r.get("action")).equals("revoke")) res = roles.remove(role) ? "revoked" : "noop";
      else if (roles.contains(role)) res = "noop";
      else {
        Set<String> clashes = conflictsOf.get(role);
        boolean clash = false;
        if (clashes != null) for (String x : roles) if (clashes.contains(x)) clash = true;
        if (clash) res = "rejected";
        else {
          roles.add(role);
          res = "granted";
        }
      }
      results.add(res);
    }
    List<Object> fin = new ArrayList<>();
    for (Map.Entry<String, TreeSet<String>> e : held.entrySet()) {
      if (e.getValue().isEmpty()) continue;
      List<Object> row = new ArrayList<>();
      row.add(e.getKey());
      row.add(new ArrayList<Object>(e.getValue()));
      fin.add(row);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("final", fin);
    return out;
  }
}
