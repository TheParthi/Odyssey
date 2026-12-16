import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-058 Run-length encoding: consecutive equal values (same type) collapse into [value, count]. */
public final class Solution {
  /** JS ===: strings equal as text, numbers equal as numbers, never a string and a number. */
  static boolean same(Object a, Object b) {
    if (a instanceof String && b instanceof String) return a.equals(b);
    if (a instanceof Number && b instanceof Number) return ((Number) a).doubleValue() == ((Number) b).doubleValue();
    return a == null && b == null;
  }

  public static Object solve(Object input) {
    List<Object> values = Json.list(Json.map(input).get("values"));
    List<Object[]> runs = new ArrayList<>();
    for (Object v : values) {
      Object[] last = runs.isEmpty() ? null : runs.get(runs.size() - 1);
      if (last != null && same(last[0], v)) last[1] = (Long) last[1] + 1;
      else runs.add(new Object[] {v, 1L});
    }
    List<Object> out = new ArrayList<>();
    for (Object[] r : runs) {
      List<Object> pair = new ArrayList<>();
      pair.add(r[0]);
      pair.add(r[1]);
      out.add(pair);
    }
    Map<String, Object> result = new LinkedHashMap<>();
    result.put("runs", out);
    result.put("valuesPerRun", runs.isEmpty() ? 0.0 : (double) values.size() / runs.size());
    return result;
  }
}
