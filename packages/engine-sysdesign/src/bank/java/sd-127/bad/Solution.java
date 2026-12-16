// Planted bug: the tolerance is added as an absolute rate instead of a relative increase.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-127 Canary analysis: promote if the canary error rate is within tolerance of the baseline, roll back if above, wait if too few requests. */
public final class Solution {
  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  private static void check(String name, Map<String, Object> s) {
    Object req = s.get("requests");
    Object err = s.get("errors");
    if (!isWhole(req) || !isWhole(err) || Json.num(err) < 0 || Json.num(err) > Json.num(req)) throw new IllegalArgumentException(name + ": errors must be between 0 and requests");
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> baseline = Json.map(in.get("baseline"));
    Map<String, Object> canary = Json.map(in.get("canary"));
    check("baseline", baseline);
    check("canary", canary);
    double bReq = Json.num(baseline.get("requests"));
    double cReq = Json.num(canary.get("requests"));
    if (bReq == 0) throw new IllegalArgumentException("baseline needs traffic to compare against");
    double tolerance = Json.num(in.get("tolerance"));
    if (!(tolerance >= 0)) throw new IllegalArgumentException("tolerance must be ≥ 0");
    double baselineRate = Json.num(baseline.get("errors")) / bReq;
    double canaryRate = cReq == 0 ? 0 : Json.num(canary.get("errors")) / cReq;
    double limit = baselineRate + tolerance;
    String decision = cReq < Json.num(in.get("minRequests")) ? "wait" : canaryRate <= limit ? "promote" : "rollback";
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("baselineRate", baselineRate);
    out.put("canaryRate", canaryRate);
    out.put("limit", limit);
    out.put("decision", decision);
    return out;
  }
}
