// Planted bug: a delivery that is already buffered is buffered again instead of reported as a duplicate.
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-102 Ordered idempotent consumer: apply each aggregate's events in sequence, buffer gaps, drop duplicates. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Long> last = new LinkedHashMap<>();
    Map<String, Set<Long>> buffered = new LinkedHashMap<>();
    List<Object> log = new ArrayList<>();
    for (Object raw : Json.list(in.get("deliveries"))) {
      Map<String, Object> d = Json.map(raw);
      String agg = Json.str(d.get("agg"));
      Object seqRaw = d.get("seq");
      boolean whole = seqRaw instanceof Long || (seqRaw instanceof Double && !Double.isInfinite((Double) seqRaw) && (Double) seqRaw == Math.rint((Double) seqRaw));
      if (!whole || Json.num(seqRaw) < 1) throw new IllegalArgumentException("Sequence numbers start at 1");
      long seq = Json.lng(seqRaw);
      long done = last.containsKey(agg) ? last.get(agg) : 0L;
      Set<Long> buf = buffered.get(agg);
      if (buf == null) {
        buf = new HashSet<>();
        buffered.put(agg, buf);
      }
      String out;
      if (seq <= done) out = "duplicate " + agg + "#" + seq;
      else if (seq > done + 1) {
        buf.add(seq);
        out = "buffer " + agg + "#" + seq;
      } else {
        StringBuilder b = new StringBuilder("apply " + agg + "#" + seq);
        long next = seq + 1;
        while (buf.remove(next)) {
          b.append(',').append(agg).append('#').append(next);
          next++;
        }
        last.put(agg, next - 1);
        out = b.toString();
      }
      log.add(out);
    }
    List<String> waiting = new ArrayList<>();
    for (Map.Entry<String, Set<Long>> e : buffered.entrySet()) for (Long n : e.getValue()) waiting.add(e.getKey() + "#" + n);
    Collections.sort(waiting);
    Map<String, Object> lastOut = new LinkedHashMap<>(last);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("log", log);
    out.put("last", lastOut);
    out.put("waiting", new ArrayList<Object>(waiting));
    return out;
  }
}
