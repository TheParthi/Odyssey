// Planted bug: fire-and-forget children (ending after their parent) are followed too.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-145 Trace critical path: from the root, repeatedly follow the awaited child that finished last (ties: longer, then by name). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> spans = new ArrayList<>();
    for (Object raw : Json.list(in.get("spans"))) spans.add(Json.map(raw));
    List<Map<String, Object>> roots = new ArrayList<>();
    Map<String, List<Map<String, Object>>> children = new HashMap<>();
    for (Map<String, Object> s : spans) {
      if (s.get("parent") == null) roots.add(s);
      else {
        String p = Json.str(s.get("parent"));
        if (!children.containsKey(p)) children.put(p, new ArrayList<Map<String, Object>>());
        children.get(p).add(s);
      }
    }
    if (roots.size() != 1) throw new IllegalArgumentException("A trace needs exactly one root span");
    Map<String, Map<String, Object>> byId = new HashMap<>();
    for (Map<String, Object> s : spans) byId.put(Json.str(s.get("id")), s);
    for (Map<String, Object> s : spans) {
      Set<String> seen = new HashSet<>();
      Map<String, Object> x = s;
      while (x != null && x.get("parent") != null) {
        if (!seen.add(Json.str(x.get("id")))) throw new IllegalArgumentException("Cycle in span parents");
        x = byId.get(Json.str(x.get("parent")));
      }
    }
    List<Object> path = new ArrayList<>();
    Set<String> visited = new HashSet<>();
    Map<String, Object> cur = roots.get(0);
    while (cur != null) {
      if (!visited.add(Json.str(cur.get("id")))) throw new IllegalArgumentException("Cycle in span parents");
      path.add(Json.str(cur.get("name")));
      double parentEnd = Json.num(cur.get("end"));
      Map<String, Object> next = null;
      List<Map<String, Object>> kids = children.get(Json.str(cur.get("id")));
      if (kids != null)
        for (Map<String, Object> c : kids)
          if ((next == null || before(c, next))) next = c;
      cur = next;
    }
    return path;
  }

  /** later end first, then longer duration, then name */
  private static boolean before(Map<String, Object> a, Map<String, Object> b) {
    double ae = Json.num(a.get("end")), be = Json.num(b.get("end"));
    if (ae != be) return ae > be;
    double ad = ae - Json.num(a.get("start")), bd = be - Json.num(b.get("start"));
    if (ad != bd) return ad > bd;
    return Json.str(a.get("name")).compareTo(Json.str(b.get("name"))) < 0;
  }
}
