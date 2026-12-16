// Planted bug: a window with no data counts as healthy instead of resetting the streak.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-130 Canary health windows: promote after a streak of healthy windows, roll back after a streak of unhealthy ones; no data resets the healthy streak. */
public final class Solution {
  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double threshold = Json.num(in.get("threshold"));
    Object paRaw = in.get("promoteAfter");
    Object raRaw = in.get("rollbackAfter");
    if (!isWhole(paRaw) || Json.num(paRaw) < 1 || !isWhole(raRaw) || Json.num(raRaw) < 1) throw new IllegalArgumentException("promoteAfter and rollbackAfter must be whole numbers ≥ 1");
    long promoteAfter = Json.lng(paRaw);
    long rollbackAfter = Json.lng(raRaw);
    long good = 0;
    long bad = 0;
    String state = "observing";
    List<Object> states = new ArrayList<>();
    List<Object> windows = Json.list(in.get("windows"));
    Map<String, Object> out = new LinkedHashMap<>();
    for (int i = 0; i < windows.size(); i++) {
      Object raw = windows.get(i);
      if (raw != null && !(Json.num(raw) >= 0 && Json.num(raw) <= 1)) throw new IllegalArgumentException("Window " + i + ": error rate must be in [0, 1]");
      if (raw == null) good++;
      else if (Json.num(raw) > threshold) {
        bad++;
        good = 0;
      } else {
        good++;
        bad = 0;
      }
      if (good >= promoteAfter) state = "promoted";
      else if (bad >= rollbackAfter) state = "rolled-back";
      states.add(state);
      if (!state.equals("observing")) {
        out.put("final", state);
        out.put("decidedAt", (long) i);
        out.put("states", states);
        return out;
      }
    }
    out.put("final", state);
    out.put("decidedAt", null);
    out.put("states", states);
    return out;
  }
}
