// Planted bug: read-write conflicts are ignored: only write-write pairs add an edge.
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-056 Conflict serializability: build the precedence graph, topologically sort (smallest name first). */
public final class Solution {
  public static Object solve(Object input) {
    List<Object> ops = Json.list(Json.map(input).get("ops"));
    Set<String> txns = new LinkedHashSet<>();
    Set<String> edges = new LinkedHashSet<>();
    List<String[]> edgeList = new ArrayList<>();
    for (int i = 0; i < ops.size(); i++) {
      Map<String, Object> a = Json.map(ops.get(i));
      String aop = Json.str(a.get("op"));
      if (!aop.equals("r") && !aop.equals("w")) throw new IllegalArgumentException("Unknown operation " + aop);
      String atx = Json.str(a.get("txn"));
      txns.add(atx);
      for (int k = i + 1; k < ops.size(); k++) {
        Map<String, Object> b = Json.map(ops.get(k));
        String btx = Json.str(b.get("txn"));
        if (!btx.equals(atx) && Json.str(b.get("item")).equals(Json.str(a.get("item"))) && (aop.equals("w") && Json.str(b.get("op")).equals("w"))) {
          if (edges.add(atx + "->" + btx)) edgeList.add(new String[] {atx, btx});
        }
      }
    }
    Map<String, Integer> indeg = new HashMap<>();
    for (String t : txns) indeg.put(t, 0);
    for (String[] e : edgeList) indeg.put(e[1], indeg.get(e[1]) + 1);
    List<Object> order = new ArrayList<>();
    List<String> ready = new ArrayList<>();
    for (String t : txns) if (indeg.get(t) == 0) ready.add(t);
    Collections.sort(ready);
    while (!ready.isEmpty()) {
      String t = ready.remove(0);
      order.add(t);
      for (String[] e : edgeList) {
        if (!e[0].equals(t)) continue;
        indeg.put(e[1], indeg.get(e[1]) - 1);
        if (indeg.get(e[1]) == 0) {
          ready.add(e[1]);
          Collections.sort(ready);
        }
      }
    }
    boolean serializable = order.size() == txns.size();
    List<String> sorted = new ArrayList<>(edges);
    Collections.sort(sorted);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("edges", new ArrayList<Object>(sorted));
    out.put("serializable", serializable);
    out.put("order", serializable ? order : null);
    return out;
  }
}
