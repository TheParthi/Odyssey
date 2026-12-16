// Planted bug: the majority side is led by its lowest id instead of its highest.
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-083 Majority side after a partition: connected components, the side with a strict majority, its highest id leads. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Long> nodes = new ArrayList<>();
    for (Object x : Json.list(in.get("nodes"))) nodes.add(Json.lng(x));
    nodes.sort(null);
    if (new HashSet<>(nodes).size() != nodes.size()) throw new IllegalArgumentException("Node ids must be unique");
    Map<Long, List<Long>> adj = new LinkedHashMap<>();
    for (Long n : nodes) adj.put(n, new ArrayList<Long>());
    for (Object linkRaw : Json.list(in.get("links"))) {
      List<Object> link = Json.list(linkRaw);
      long a = Json.lng(link.get(0));
      long b = Json.lng(link.get(1));
      List<Long> la = adj.get(a);
      List<Long> lb = adj.get(b);
      if (la == null || lb == null) throw new IllegalArgumentException("Link " + a + "–" + b + " names an unknown node");
      la.add(b);
      lb.add(a);
    }
    Set<Long> seen = new HashSet<>();
    List<Object> components = new ArrayList<>();
    List<Long> majority = null;
    for (Long s : nodes) {
      if (seen.contains(s)) continue;
      List<Long> comp = new ArrayList<>();
      ArrayDeque<Long> queue = new ArrayDeque<>();
      queue.add(s);
      seen.add(s);
      while (!queue.isEmpty()) {
        Long x = queue.poll();
        comp.add(x);
        for (Long y : adj.get(x)) if (seen.add(y)) queue.add(y);
      }
      comp.sort(null);
      components.add(new ArrayList<Object>(comp));
      if (majority == null && comp.size() * 2 > nodes.size()) majority = comp;
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("components", components);
    out.put("majority", majority == null ? null : new ArrayList<Object>(majority));
    out.put("leader", majority == null ? null : majority.get(0));
    return out;
  }
}
