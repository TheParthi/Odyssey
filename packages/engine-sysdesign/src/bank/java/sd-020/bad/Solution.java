// Planted bug: a tie goes to the second sample instead of the lower-numbered server.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-020 Power of two choices: send each request to the less loaded of two sampled servers. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double serversRaw = Json.num(in.get("servers"));
    if (serversRaw != Math.rint(serversRaw) || serversRaw < 1) throw new IllegalArgumentException("servers must be ≥ 1");
    int servers = (int) serversRaw;
    long[] loads = new long[servers];
    long[] single = new long[servers];
    for (Object o : Json.list(in.get("picks"))) {
      List<Object> pick = Json.list(o);
      double ra = Json.num(pick.get(0));
      double rb = Json.num(pick.get(1));
      for (double x : new double[] {ra, rb}) {
        if (x != Math.rint(x) || x < 0 || x >= servers) throw new IllegalArgumentException("Pick (" + Json.write(pick.get(0)) + ", " + Json.write(pick.get(1)) + ") is out of range");
      }
      int a = (int) ra;
      int b = (int) rb;
      int choice = loads[b] <= loads[a] ? b : a;
      loads[choice]++;
      single[a]++;
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("loads", asList(loads));
    out.put("maxLoad", max(loads));
    out.put("singleChoiceLoads", asList(single));
    out.put("singleChoiceMax", max(single));
    return out;
  }

  static List<Object> asList(long[] xs) {
    List<Object> out = new ArrayList<>();
    for (long x : xs) out.add(x);
    return out;
  }

  static long max(long[] xs) {
    long m = Long.MIN_VALUE;
    for (long x : xs) m = Math.max(m, x);
    return m;
  }
}
