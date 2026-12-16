// Planted bug: a later field resolved as often as the heaviest one replaces it (>= instead of >), so ties go to the last path.
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-026 GraphQL cost: each field costs how many times it resolves; lists multiply their children by `first`. */
public final class Solution {
  private double cost = 0;
  private String heaviestPath = "";
  private double heaviestCost = -1;

  private void visit(List<Object> nodes, double multiplier, String prefix, int depth) {
    if (depth > 20) throw new IllegalArgumentException("Query nested deeper than 20 levels");
    for (Object o : nodes) {
      Map<String, Object> n = Json.map(o);
      String field = Json.str(n.get("field"));
      Object first = n.get("first");
      if (first != null && (Json.num(first) != Math.rint(Json.num(first)) || Json.num(first) < 0)) throw new IllegalArgumentException(field + ": first must be a whole number ≥ 0");
      String path = prefix.isEmpty() ? field : prefix + "." + field;
      cost += multiplier;
      if (multiplier >= heaviestCost) {
        heaviestCost = multiplier;
        heaviestPath = path;
      }
      if (n.get("children") != null) visit(Json.list(n.get("children")), multiplier * (first == null ? 1 : Json.num(first)), path, depth + 1);
    }
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double maxCost = Json.num(in.get("maxCost"));
    if (!(maxCost > 0)) throw new IllegalArgumentException("maxCost must be positive");
    Solution s = new Solution();
    s.visit(Json.list(in.get("query")), 1, "", 0);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("cost", s.cost);
    out.put("allowed", s.cost <= maxCost);
    out.put("heaviestPath", s.heaviestPath);
    return out;
  }
}
