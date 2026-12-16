// Planted bug: only direct children of the compromised key are exposed, not their descendants.
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** sd-147 Key blast radius: a compromised key exposes every key it wraps (transitively) and every object those keys encrypt. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, List<String>> children = new HashMap<>();
    Set<String> known = new HashSet<>();
    for (Object raw : Json.list(in.get("wraps"))) {
      Map<String, Object> w = Json.map(raw);
      String parent = Json.str(w.get("parent"));
      String child = Json.str(w.get("child"));
      if (!children.containsKey(parent)) children.put(parent, new ArrayList<String>());
      children.get(parent).add(child);
      known.add(parent);
      known.add(child);
    }
    List<Map<String, Object>> data = new ArrayList<>();
    for (Object raw : Json.list(in.get("data"))) {
      Map<String, Object> d = Json.map(raw);
      data.add(d);
      known.add(Json.str(d.get("key")));
    }
    String compromised = Json.str(in.get("compromised"));
    if (!known.contains(compromised)) throw new IllegalArgumentException("Unknown key " + compromised);
    Set<String> reached = new TreeSet<>();
    reached.add(compromised);
    ArrayDeque<String> stack = new ArrayDeque<>();
    stack.push(compromised);
    while (!stack.isEmpty()) {
      List<String> kids = children.get(stack.pop());
      if (kids == null) continue;
      for (String c : kids) reached.add(c);
      break;
    }
    List<String> objects = new ArrayList<>();
    for (Map<String, Object> d : data) if (reached.contains(Json.str(d.get("key")))) objects.add(Json.str(d.get("object")));
    Collections.sort(objects);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("keys", new ArrayList<Object>(reached));
    out.put("objects", new ArrayList<Object>(objects));
    return out;
  }
}
