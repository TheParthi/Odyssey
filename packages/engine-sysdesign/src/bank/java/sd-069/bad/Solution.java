// Planted bug: the cost counts only the final result size, not every intermediate result.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-069 Join order: branch and bound over left-deep orders without cross products; cost = sum of intermediate sizes. */
public final class Solution {
  private final List<String> names;
  private final Map<String, Object> tables;
  private final List<Object> joins;
  private List<String> bestOrder = null;
  private double bestCost = 0;

  private Solution(Map<String, Object> tables, List<Object> joins) {
    this.tables = tables;
    this.joins = joins;
    this.names = new ArrayList<>(new TreeMap<>(tables).keySet());
  }

  private Double sel(String x, String y) {
    for (Object o : joins) {
      Map<String, Object> j = Json.map(o);
      String a = Json.str(j.get("a"));
      String b = Json.str(j.get("b"));
      if ((a.equals(x) && b.equals(y)) || (a.equals(y) && b.equals(x))) return Json.num(j.get("sel"));
    }
    return null;
  }

  private void walk(List<String> order, double size, double cost) {
    if (bestOrder != null && cost >= bestCost) return;
    if (order.size() == names.size()) {
      bestOrder = new ArrayList<>(order);
      bestCost = cost;
      return;
    }
    for (String t : names) {
      if (order.contains(t)) continue;
      double card = Json.num(tables.get(t));
      List<String> next = new ArrayList<>(order);
      next.add(t);
      if (order.isEmpty()) {
        walk(next, card, 0);
        continue;
      }
      double rows = size * card;
      boolean any = false;
      for (String o : order) {
        Double s = sel(o, t);
        if (s != null) {
          rows *= s;
          any = true;
        }
      }
      if (!any) continue;
      walk(next, rows, rows);
    }
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Solution s = new Solution(Json.map(in.get("tables")), Json.list(in.get("joins")));
    s.walk(new ArrayList<>(), 0, 0);
    if (s.bestOrder == null) throw new IllegalArgumentException("No join order exists without a cross product");
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("order", new ArrayList<Object>(s.bestOrder));
    out.put("cost", (double) Math.round(s.bestCost));
    return out;
  }
}
