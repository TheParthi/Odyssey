// Planted bug: on receive the merged clock is not ticked for the receiving node.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-088 Vector clock on receive: merge entry-wise max, then tick your own entry. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String node = Json.str(in.get("node"));
    Map<String, Double> clock = new LinkedHashMap<>();
    for (Map.Entry<String, Object> e : Json.map(in.get("clock")).entrySet()) clock.put(e.getKey(), Json.num(e.getValue()));
    List<Object> out = new ArrayList<>();
    for (Object e : Json.list(in.get("events"))) {
      if (!(e instanceof String)) {
        Map<String, Object> recv = Json.map(Json.map(e).get("recv"));
        double theirs = recv.containsKey(node) ? Json.num(recv.get(node)) : 0;
        if (theirs > get(clock, node)) throw new IllegalArgumentException("Message claims more of " + node + "'s own entry than " + node + " has produced");
        for (Map.Entry<String, Object> kv : recv.entrySet()) clock.put(kv.getKey(), Math.max(get(clock, kv.getKey()), Json.num(kv.getValue())));
      }
      if (e instanceof String) clock.put(node, get(clock, node) + 1);
      out.add(show(clock));
    }
    return out;
  }

  private static double get(Map<String, Double> clock, String k) {
    Double v = clock.get(k);
    return v == null ? 0 : v;
  }

  private static String show(Map<String, Double> clock) {
    StringBuilder b = new StringBuilder();
    for (Map.Entry<String, Double> kv : new TreeMap<>(clock).entrySet()) {
      if (!(kv.getValue() > 0)) continue;
      if (b.length() > 0) b.append(',');
      b.append(kv.getKey()).append(':').append(js(kv.getValue()));
    }
    return b.toString();
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
