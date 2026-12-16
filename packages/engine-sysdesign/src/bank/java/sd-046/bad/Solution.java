// Planted bug: the middle key is copied into the right half as well as promoted (a B+tree leaf rule applied to a B-tree).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-046 B-tree leaf split: insert in order; on overflow promote the middle key and split around it. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> keys = Json.list(in.get("keys"));
    double maxKeys = Json.num(in.get("maxKeys"));
    Object insert = in.get("insert");
    double x = Json.num(insert);
    if (maxKeys != Math.rint(maxKeys) || maxKeys < 2) throw new IllegalArgumentException("maxKeys must be a whole number ≥ 2");
    if (keys.size() > maxKeys) throw new IllegalArgumentException("The leaf already holds more keys than allowed");
    for (int i = 1; i < keys.size(); i++) if (Json.num(keys.get(i)) <= Json.num(keys.get(i - 1))) throw new IllegalArgumentException("keys must be sorted ascending without duplicates");
    for (Object k : keys) if (Json.num(k) == x) throw new IllegalArgumentException(Json.write(insert) + " is already in the leaf");
    int lo = 0;
    int hi = keys.size();
    while (lo < hi) {
      int mid = (lo + hi) >>> 1;
      if (Json.num(keys.get(mid)) < x) lo = mid + 1;
      else hi = mid;
    }
    List<Object> all = new ArrayList<>(keys);
    all.add(lo, insert);
    Map<String, Object> out = new LinkedHashMap<>();
    if (all.size() <= maxKeys) {
      out.put("split", false);
      out.put("node", all);
      return out;
    }
    int mid = all.size() / 2;
    out.put("split", true);
    out.put("left", new ArrayList<>(all.subList(0, mid)));
    out.put("promoted", all.get(mid));
    out.put("right", new ArrayList<>(all.subList(mid, all.size())));
    return out;
  }
}
