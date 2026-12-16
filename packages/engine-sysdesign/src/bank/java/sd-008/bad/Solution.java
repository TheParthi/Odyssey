// Planted bug: the services taken down are not sorted.
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/** sd-008 Failure domains: which host, rack or zone takes down every replica of a service. */
public final class Solution {
  private static final String[] ORDER = {"host", "rack", "zone"};

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Map<String, Object>> byName = new LinkedHashMap<>();
    List<Object> hosts = Json.list(in.get("hosts"));
    for (Object o : hosts) {
      Map<String, Object> h = Json.map(o);
      byName.put(Json.str(h.get("name")), h);
    }
    if (byName.size() != hosts.size()) throw new IllegalArgumentException("Two hosts share a name");
    List<Object> services = Json.list(in.get("services"));
    for (Object o : services) {
      Map<String, Object> s = Json.map(o);
      String name = Json.str(s.get("name"));
      List<Object> on = Json.list(s.get("hosts"));
      if (on.isEmpty()) throw new IllegalArgumentException(name + " has no replicas");
      for (Object h : on) if (!byName.containsKey(Json.str(h))) throw new IllegalArgumentException(name + " runs on unknown host " + Json.str(h));
    }
    List<Object> found = new ArrayList<>();
    for (String kind : ORDER) {
      String field = kind.equals("host") ? "name" : kind;
      TreeSet<String> domains = new TreeSet<>();
      for (Map<String, Object> h : byName.values()) domains.add(Json.str(h.get(field)));
      for (String domain : domains) {
        List<String> takesDown = new ArrayList<>();
        for (Object o : services) {
          Map<String, Object> s = Json.map(o);
          boolean all = true;
          for (Object h : Json.list(s.get("hosts"))) if (!Json.str(byName.get(Json.str(h)).get(field)).equals(domain)) all = false;
          if (all) takesDown.add(Json.str(s.get("name")));
        }

        if (!takesDown.isEmpty()) {
          Map<String, Object> point = new LinkedHashMap<>();
          point.put("kind", kind);
          point.put("domain", domain);
          point.put("takesDown", new ArrayList<Object>(takesDown));
          found.add(point);
        }
      }
    }
    return found;
  }
}
