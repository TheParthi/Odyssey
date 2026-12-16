// Planted bug: events at or before the checkpoint are applied again after a restart.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-065 Incremental materialized view: apply each change after the checkpoint as +/- deltas to (sum, count). */
public final class Solution {
  private final TreeMap<String, double[]> groups = new TreeMap<>(); // sum, count

  private void apply(Object rowRaw, int sign) {
    Map<String, Object> row = Json.map(rowRaw);
    String region = Json.str(row.get("region"));
    double[] g = groups.getOrDefault(region, new double[] {0, 0});
    double sum = g[0] + sign * Json.num(row.get("amount"));
    double count = g[1] + sign;
    if (count < 0) throw new IllegalArgumentException("Delete from " + region + " would make its count negative");
    if (count == 0) groups.remove(region);
    else groups.put(region, new double[] {sum, count});
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Solution v = new Solution();
    for (Object o : Json.list(in.get("view"))) {
      List<Object> r = Json.list(o);
      v.groups.put(Json.str(r.get(0)), new double[] {Json.num(r.get(1)), Json.num(r.get(2))});
    }
    double checkpoint = Json.num(in.get("checkpoint"));
    double prev = Double.NEGATIVE_INFINITY;
    for (Object o : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(o);
      double offset = Json.num(e.get("offset"));
      if (offset <= prev) throw new IllegalArgumentException("Change offsets must increase");
      prev = offset;
      String op = Json.str(e.get("op"));
      if (op.equals("insert")) v.apply(e.get("row"), 1);
      else if (op.equals("delete")) v.apply(e.get("row"), -1);
      else {
        v.apply(e.get("before"), -1);
        v.apply(e.get("after"), 1);
      }
      checkpoint = offset;
    }
    List<Object> view = new ArrayList<>();
    for (Map.Entry<String, double[]> g : v.groups.entrySet()) {
      List<Object> r = new ArrayList<>();
      r.add(g.getKey());
      r.add(g.getValue()[0]);
      r.add(g.getValue()[1]);
      view.add(r);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("view", view);
    out.put("checkpoint", checkpoint);
    return out;
  }
}
