// Planted bug: a parallel group uses the series rule (multiplies availabilities instead of unavailabilities).
import java.util.List;
import java.util.Map;

/** sd-001 Calculate System Availability: series multiply availabilities, parallel multiply unavailabilities. */
public final class Solution {
  public static Object solve(Object input) {
    return Double.valueOf(availabilityOf(Json.map(input)));
  }

  private static double availabilityOf(Map<String, Object> block) {
    String name = Json.str(block.get("name"));
    String kind = Json.str(block.get("kind"));
    if (kind.equals("component")) {
      Object raw = block.get("availability");
      double a = raw instanceof Number ? ((Number) raw).doubleValue() : Double.NaN;
      if (!(a >= 0 && a <= 1)) throw new IllegalArgumentException(name + ": availability must be between 0 and 1");
      return a;
    }
    List<Object> parts = Json.list(block.get("parts"));
    if (parts.isEmpty()) throw new IllegalArgumentException(name + ": a group needs at least one part");
    boolean series = kind.equals("series");
    double up = 1;
    double down = 1;
    for (Object part : parts) {
      double a = availabilityOf(Json.map(part));
      up *= a;
      down *= 1 - a;
    }
    return up;
  }
}
