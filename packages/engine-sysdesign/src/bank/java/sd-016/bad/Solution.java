// Planted bug: an overlapping segment is delivered whole, repeating bytes already delivered.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-016 TCP reassembly: deliver contiguous bytes from the ISN, buffer (merged) ranges beyond the gap. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<long[]> segs = new ArrayList<>(); // seq, index into data
    List<String> data = new ArrayList<>();
    for (Object o : Json.list(in.get("segments"))) {
      Map<String, Object> s = Json.map(o);
      String d = Json.str(s.get("data"));
      double seq = Json.num(s.get("seq"));
      if (d.isEmpty() || seq != Math.rint(seq) || Double.isInfinite(seq)) throw new IllegalArgumentException("Segments need a whole sequence number and non-empty data");
      segs.add(new long[] {(long) seq, data.size()});
      data.add(d);
    }
    segs.sort((a, b) -> Long.compare(a[0], b[0]));
    long cursor = Json.lng(in.get("isn"));
    StringBuilder delivered = new StringBuilder();
    boolean progress = true;
    while (progress) {
      progress = false;
      for (long[] s : segs) {
        String d = data.get((int) s[1]);
        long end = s[0] + d.length();
        if (s[0] <= cursor && end > cursor) {
          delivered.append(d);
          cursor = end;
          progress = true;
        }
      }
    }
    List<long[]> buffered = new ArrayList<>();
    for (long[] s : segs) {
      if (s[0] <= cursor) continue;
      long a = s[0];
      long b = s[0] + data.get((int) s[1]).length();
      long[] last = buffered.isEmpty() ? null : buffered.get(buffered.size() - 1);
      if (last != null && a <= last[1]) last[1] = Math.max(last[1], b);
      else buffered.add(new long[] {a, b});
    }
    List<Object> ranges = new ArrayList<>();
    for (long[] r : buffered) {
      List<Object> pair = new ArrayList<>();
      pair.add(r[0]);
      pair.add(r[1]);
      ranges.add(pair);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("delivered", delivered.toString());
    out.put("nextExpected", cursor);
    out.put("buffered", ranges);
    return out;
  }
}
