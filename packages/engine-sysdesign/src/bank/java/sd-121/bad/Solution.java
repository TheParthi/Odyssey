// Planted bug: the mean load ignores idle reducers, so skew and hot keys are judged against too high a mean.
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-121 Reducer skew: hash-partition keys to reducers, measure max/mean load, and name the hot keys above the mean. */
public final class Solution {
  private static long fnv1a(String s) {
    long h = 0x811c9dc5L;
    for (int i = 0; i < s.length(); i++) {
      h ^= s.charAt(i);
      h = (h * 0x01000193L) & 0xffffffffL;
    }
    return h;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object rRaw = in.get("reducers");
    boolean whole = rRaw instanceof Long || (rRaw instanceof Double && !Double.isInfinite((Double) rRaw) && (Double) rRaw == Math.rint((Double) rRaw));
    if (!whole || Json.num(rRaw) < 1) throw new IllegalArgumentException("Need at least one reducer");
    int reducers = (int) Json.lng(rRaw);
    Map<String, Object> counts = Json.map(in.get("counts"));
    double[] loads = new double[reducers];
    double total = 0;
    for (Map.Entry<String, Object> e : counts.entrySet()) {
      double n = Json.num(e.getValue());
      loads[(int) (fnv1a(e.getKey()) % reducers)] += n;
      total += n;
    }
    int busy = 0;
    for (double l : loads) if (l > 0) busy++;
    double mean = total / Math.max(1, busy);
    int maxReducer = 0;
    for (int i = 1; i < reducers; i++) if (loads[i] > loads[maxReducer]) maxReducer = i;
    double max = loads[maxReducer];
    List<String> hot = new ArrayList<>();
    for (Map.Entry<String, Object> e : counts.entrySet()) if (Json.num(e.getValue()) > mean) hot.add(e.getKey());
    Collections.sort(hot);
    List<Object> loadList = new ArrayList<>();
    for (double l : loads) loadList.add(l);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("loads", loadList);
    out.put("maxReducer", (long) maxReducer);
    out.put("skew", mean == 0 ? 1.0 : Math.floor(max / mean * 100 + 0.5) / 100);
    out.put("hotKeys", new ArrayList<Object>(hot));
    return out;
  }
}
