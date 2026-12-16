// Planted bug: each stored value is the plain delta, not the delta of deltas.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-048 Delta-of-delta timestamp encoding (Gorilla): first value, first delta, then changes in the delta. */
public final class Solution {
  public static Object solve(Object input) {
    List<Object> raw = Json.list(Json.map(input).get("timestamps"));
    long[] ts = new long[raw.size()];
    for (int i = 0; i < ts.length; i++) {
      double d = Json.num(raw.get(i));
      if (d != Math.rint(d) || Double.isInfinite(d)) throw new IllegalArgumentException("timestamps must be whole seconds");
      ts[i] = (long) d;
      if (i > 0 && ts[i] < ts[i - 1]) throw new IllegalArgumentException("timestamps must not go backwards");
    }
    Map<String, Object> out = new LinkedHashMap<>();
    List<Object> dods = new ArrayList<>();
    long zeros = 0;
    for (int i = 2; i < ts.length; i++) {
      long dod = ts[i] - ts[i - 1];
      dods.add(dod);
      if (dod == 0) zeros++;
    }
    out.put("first", ts.length > 0 ? (Object) ts[0] : null);
    out.put("firstDelta", ts.length > 1 ? (Object) (ts[1] - ts[0]) : null);
    out.put("deltaOfDeltas", dods);
    out.put("zeros", zeros);
    return out;
  }
}
