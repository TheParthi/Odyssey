// Planted bug: a gap exactly equal to the limit starts a new session.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-122 Session windows: per user, sorted events split into sessions wherever the gap exceeds the limit. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double gap = Json.num(in.get("gap"));
    if (!(gap > 0)) throw new IllegalArgumentException("gap must be positive");
    TreeMap<String, List<Double>> byUser = new TreeMap<>();
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      String user = Json.str(e.get("user"));
      if (!byUser.containsKey(user)) byUser.put(user, new ArrayList<Double>());
      byUser.get(user).add(Json.num(e.get("t")));
    }
    List<Object> out = new ArrayList<>();
    for (Map.Entry<String, List<Double>> kv : byUser.entrySet()) {
      String user = kv.getKey();
      List<Double> ts = kv.getValue();
      ts.sort(null);
      double start = ts.get(0);
      double prev = start;
      long n = 0;
      for (double t : ts) {
        if (n > 0 && t - prev >= gap) {
          out.add(user + ": " + js(start) + "-" + js(prev) + " (" + n + ")");
          start = t;
          n = 0;
        }
        prev = t;
        n++;
      }
      out.add(user + ": " + js(start) + "-" + js(prev) + " (" + n + ")");
    }
    return out;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
