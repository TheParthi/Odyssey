// Planted bug: a quadrant holding exactly capacity points still splits (< instead of <=).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-107 Point quadtree: split a quadrant holding more than capacity points into four, until maxDepth. */
public final class Solution {
  private long capacity;
  private long maxDepth;
  private long leaves;
  private long nonEmptyLeaves;
  private long depth;
  private long overfull;

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double x0 = Json.num(in.get("x0"));
    double y0 = Json.num(in.get("y0"));
    double size = Json.num(in.get("size"));
    Object capRaw = in.get("capacity");
    Object depthRaw = in.get("maxDepth");
    if (!(size > 0) || !isWhole(capRaw) || Json.num(capRaw) < 1 || !isWhole(depthRaw) || Json.num(depthRaw) < 0)
      throw new IllegalArgumentException("size > 0, capacity ≥ 1 and maxDepth ≥ 0 are required");
    List<double[]> points = new ArrayList<>();
    for (Object raw : Json.list(in.get("points"))) {
      List<Object> p = Json.list(raw);
      double x = Json.num(p.get(0));
      double y = Json.num(p.get(1));
      if (x < x0 || x >= x0 + size || y < y0 || y >= y0 + size) throw new IllegalArgumentException("Point (" + js(x) + ", " + js(y) + ") is outside the region");
      points.add(new double[] {x, y});
    }
    Solution t = new Solution();
    t.capacity = Json.lng(capRaw);
    t.maxDepth = Json.lng(depthRaw);
    t.build(x0, y0, size, 0, points);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("leaves", t.leaves);
    out.put("nonEmptyLeaves", t.nonEmptyLeaves);
    out.put("depth", t.depth);
    out.put("overfull", t.overfull);
    return out;
  }

  private void build(double x, double y, double s, long d, List<double[]> pts) {
    if (pts.size() < capacity || d == maxDepth) {
      leaves++;
      if (!pts.isEmpty()) nonEmptyLeaves++;
      if (pts.size() > capacity) overfull++;
      depth = Math.max(depth, d);
      return;
    }
    double h = s / 2;
    double mx = x + h;
    double my = y + h;
    List<double[]> sw = new ArrayList<>();
    List<double[]> se = new ArrayList<>();
    List<double[]> nw = new ArrayList<>();
    List<double[]> ne = new ArrayList<>();
    for (double[] p : pts) {
      if (p[1] < my) (p[0] < mx ? sw : se).add(p);
      else (p[0] < mx ? nw : ne).add(p);
    }
    build(x, y, h, d + 1, sw);
    build(mx, y, h, d + 1, se);
    build(x, my, h, d + 1, nw);
    build(mx, my, h, d + 1, ne);
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
