// Planted bug: the slowest allowed repair is reported in hours, not converted to minutes.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-003 Recovery targets: availability = MTBF / (MTBF + MTTR), and what MTTR or MTBF a target needs. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double mtbf = Json.num(in.get("mtbfHours"));
    double mttr = Json.num(in.get("currentMttrHours"));
    double target = Json.num(in.get("targetAvailability"));
    if (!(mtbf > 0) || !(mttr >= 0)) throw new IllegalArgumentException("MTBF must be positive and MTTR not negative");
    if (!(target > 0 && target < 1)) throw new IllegalArgumentException("Target availability must be strictly between 0 and 1");
    double current = mtbf / (mtbf + mttr);
    double maxMttrHours = (mtbf * (1 - target)) / target;
    double requiredMtbfHours = (mttr * target) / (1 - target);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("currentAvailability", current);
    out.put("meetsTarget", current >= target);
    out.put("maxMttrMinutes", maxMttrHours);
    out.put("requiredMtbfHours", requiredMtbfHours);
    return out;
  }
}
