// Planted bug: the cursor compares createdAt only, so rows sharing the cursor's timestamp are skipped.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-064 Keyset pagination: binary search for the first row after the cursor (createdAt desc, id desc). */
public final class Solution {
  /** a comes after b in (createdAt desc, id desc) order. */
  static boolean comesAfter(Map<String, Object> a, Map<String, Object> b) {
    double ac = Json.num(a.get("createdAt"));
    double bc = Json.num(b.get("createdAt"));
    return ac < bc;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double limit = Json.num(in.get("limit"));
    if (limit != Math.rint(limit) || limit < 1) throw new IllegalArgumentException("limit must be a whole number ≥ 1");
    List<Map<String, Object>> rows = new ArrayList<>();
    for (Object o : Json.list(in.get("rows"))) rows.add(Json.map(o));
    for (int i = 1; i < rows.size(); i++) if (!comesAfter(rows.get(i), rows.get(i - 1))) throw new IllegalArgumentException("rows must be sorted by (createdAt desc, id desc) with no duplicates");
    int lo = 0;
    if (in.get("after") != null) {
      Map<String, Object> after = Json.map(in.get("after"));
      int hi = rows.size();
      while (lo < hi) {
        int mid = (lo + hi) >>> 1;
        if (!comesAfter(rows.get(mid), after)) lo = mid + 1;
        else hi = mid;
      }
    }
    long end = Math.min(rows.size(), lo + (long) limit);
    List<Object> page = new ArrayList<>();
    for (int i = lo; i < end; i++) page.add(rows.get(i).get("id"));
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("page", page);
    if (!page.isEmpty() && lo + limit < rows.size()) {
      Map<String, Object> last = rows.get((int) end - 1);
      Map<String, Object> cursor = new LinkedHashMap<>();
      cursor.put("createdAt", last.get("createdAt"));
      cursor.put("id", last.get("id"));
      out.put("nextCursor", cursor);
    } else {
      out.put("nextCursor", null);
    }
    return out;
  }
}
