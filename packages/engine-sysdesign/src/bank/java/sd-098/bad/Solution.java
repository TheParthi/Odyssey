// Planted bug: the checkpoint jumps to the highest ack, skipping gaps.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeSet;

/** sd-098 Outbox checkpoint: advance only over a contiguous run of acks; acks above a gap are held. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object cpRaw = in.get("checkpoint");
    if (!isWhole(cpRaw) || Json.num(cpRaw) < 0) throw new IllegalArgumentException("checkpoint must be a whole number ≥ 0");
    long cp = Json.lng(cpRaw);
    TreeSet<Long> above = new TreeSet<>();
    List<Object> afterEach = new ArrayList<>();
    for (Object raw : Json.list(in.get("acks"))) {
      if (!isWhole(raw) || Json.num(raw) < 1) throw new IllegalArgumentException("Sequence numbers start at 1");
      long a = Json.lng(raw);
      if (a > cp) {
        above.add(a);
        cp = a;
        above.headSet(cp + 1).clear();
      }
      afterEach.add(cp);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("afterEach", afterEach);
    out.put("final", cp);
    out.put("pending", new ArrayList<Object>(above));
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }
}
