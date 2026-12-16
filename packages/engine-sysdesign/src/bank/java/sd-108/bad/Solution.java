// Planted bug: children are visited even when their bounding box misses the query.
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-108 R-tree range query: descend only into children whose bounding box overlaps the query. */
public final class Solution {
  private final double[] q;
  private final List<String> matches = new ArrayList<>();
  private final List<Object> visited = new ArrayList<>();

  private Solution(double[] q) {
    this.q = q;
  }

  private static double[] box(Object raw) {
    Map<String, Object> b = Json.map(raw);
    return new double[] {Json.num(b.get("minX")), Json.num(b.get("minY")), Json.num(b.get("maxX")), Json.num(b.get("maxY"))};
  }

  private static boolean valid(double[] b) {
    return b[0] <= b[2] && b[1] <= b[3];
  }

  private boolean hits(double[] b) {
    return b[0] <= q[2] && q[0] <= b[2] && b[1] <= q[3] && q[1] <= b[3];
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double[] q = box(in.get("query"));
    if (!valid(q)) throw new IllegalArgumentException("A box needs min ≤ max on both axes");
    Solution s = new Solution(q);
    s.visit(Json.map(in.get("root")));
    Collections.sort(s.matches);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("matches", new ArrayList<Object>(s.matches));
    out.put("visited", s.visited);
    return out;
  }

  private void visit(Map<String, Object> n) {
    visited.add(Json.str(n.get("name")));
    if (n.get("entries") != null)
      for (Object raw : Json.list(n.get("entries"))) {
        Map<String, Object> e = Json.map(raw);
        if (hits(box(e.get("box")))) matches.add(Json.str(e.get("id")));
      }
    if (n.get("children") != null)
      for (Object raw : Json.list(n.get("children"))) {
        Map<String, Object> c = Json.map(raw);
        double[] mbr = box(c.get("mbr"));
        if (!valid(mbr)) throw new IllegalArgumentException("Node " + Json.str(c.get("name")) + " has an invalid box");
        visit(c);
      }
  }
}
