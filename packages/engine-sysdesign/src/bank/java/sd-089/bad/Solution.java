// Planted bug: when the message's l wins, the counter restarts at 0 instead of c_m + 1.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-089 Hybrid logical clock: l tracks the largest physical time seen, c breaks ties; drifting messages are rejected. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double maxDrift = Json.num(in.get("maxDrift"));
    if (!(maxDrift >= 0)) throw new IllegalArgumentException("maxDrift must be non-negative");
    double l = Json.num(in.get("l"));
    double c = Json.num(in.get("c"));
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      double pt = Json.num(e.get("pt"));
      if (Json.str(e.get("type")).equals("local")) {
        double next = Math.max(l, pt);
        c = next == l ? c + 1 : 0;
        l = next;
      } else {
        double ml = Json.num(e.get("l"));
        double mc = Json.num(e.get("c"));
        if (ml - pt > maxDrift) {
          out.add("rejected (drift " + js(ml - pt) + ")");
          continue;
        }
        double next = Math.max(Math.max(l, ml), pt);
        if (next == l && next == ml) c = Math.max(c, mc) + 1;
        else if (next == l) c = c + 1;
        else if (next == ml) c = 0;
        else c = 0;
        l = next;
      }
      out.add(js(l) + "." + js(c));
    }
    return out;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
