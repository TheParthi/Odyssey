// Planted bug: ORDER BY is matched against the index from its first column, not after the equality prefix.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-068 Composite index plan: seek prefix, residual filters, covering, and whether ORDER BY needs a sort. */
public final class Solution {
  static List<String> strings(Object raw) {
    List<String> out = new ArrayList<>();
    for (Object o : Json.list(raw)) out.add(Json.str(o));
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> index = strings(in.get("index"));
    if (index.isEmpty()) throw new IllegalArgumentException("Index needs at least one column");
    List<String> whereCols = new ArrayList<>();
    Map<String, String> pred = new HashMap<>();
    for (Object o : Json.list(in.get("where"))) {
      Map<String, Object> w = Json.map(o);
      whereCols.add(Json.str(w.get("col")));
      pred.put(Json.str(w.get("col")), Json.str(w.get("op")));
    }
    List<String> orderBy = strings(in.get("orderBy"));
    List<Object> used = new ArrayList<>();
    int equalities = 0;
    for (String col : index) {
      String op = pred.get(col);
      if (op == null) break;
      used.add(col);
      if (op.equals("range")) break;
      equalities++;
    }
    List<Object> residual = new ArrayList<>();
    for (String c : whereCols) if (!used.contains(c)) residual.add(c);
    Set<String> needed = new LinkedHashSet<>(strings(in.get("select")));
    needed.addAll(whereCols);
    needed.addAll(orderBy);
    boolean covering = index.containsAll(needed);
    boolean sortAvoided = orderBy.isEmpty();
    if (!sortAvoided && !used.isEmpty()) {
      sortAvoided = true;
      for (int i = 0; i < orderBy.size(); i++) {
        int at = i;
        if (at >= index.size() || !index.get(at).equals(orderBy.get(i))) sortAvoided = false;
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("access", used.isEmpty() ? "full-scan" : "seek");
    out.put("used", used);
    out.put("residual", residual);
    out.put("covering", covering);
    out.put("sortAvoided", sortAvoided);
    return out;
  }
}
