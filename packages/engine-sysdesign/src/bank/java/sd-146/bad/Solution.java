// Planted bug: overlapping children are summed instead of merged, so shared time is subtracted twice.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

/** sd-146 Span exclusive (self) time: duration minus the union of its children's intervals, clipped to the span. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> spans = new ArrayList<>();
    for (Object raw : Json.list(in.get("spans"))) {
      Map<String, Object> s = Json.map(raw);
      if (Json.num(s.get("end")) < Json.num(s.get("start"))) throw new IllegalArgumentException("Span " + Json.str(s.get("name")) + " ends before it starts");
      spans.add(s);
    }
    List<Object> out = new ArrayList<>();
    for (Map<String, Object> s : spans) {
      double start = Json.num(s.get("start"));
      double end = Json.num(s.get("end"));
      String id = Json.str(s.get("id"));
      List<double[]> kids = new ArrayList<>();
      for (Map<String, Object> c : spans) {
        if (!id.equals(c.get("parent"))) continue;
        double a = Math.max(Json.num(c.get("start")), start);
        double b = Math.min(Json.num(c.get("end")), end);
        if (b > a) kids.add(new double[] {a, b});
      }
      kids.sort((x, y) -> Double.compare(x[0], y[0]));
      double covered = 0;
      double curStart = Double.NEGATIVE_INFINITY;
      double curEnd = Double.NEGATIVE_INFINITY;
      for (double[] k : kids) {
        if (k[0] > curEnd) {
          if (curEnd > curStart) covered += curEnd - curStart;
          curStart = k[0];
          curEnd = k[1];
        } else {
          covered += curEnd - curStart;
          curStart = k[0];
          curEnd = k[1];
        }
      }
      if (curEnd > curStart) covered += curEnd - curStart;
      out.add(new ArrayList<Object>(Arrays.asList((Object) Json.str(s.get("name")), end - start - covered)));
    }
    return out;
  }
}
