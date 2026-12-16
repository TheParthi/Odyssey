// Planted bug: a write with the same token as the highest is rejected (<= instead of <), so the lock holder cannot write twice.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-079 Fencing tokens: the storage rejects any write whose token is below the highest it has seen. */
public final class Solution {
  public static Object solve(Object input) {
    Object highest = null;
    String value = null;
    List<Object> results = new ArrayList<>();
    for (Object o : Json.list(Json.map(input).get("writes"))) {
      Map<String, Object> w = Json.map(o);
      double token = Json.num(w.get("token"));
      if (token != Math.rint(token) || token < 0) throw new IllegalArgumentException(Json.str(w.get("client")) + ": token must be a non-negative whole number");
      if (highest != null && token <= Json.num(highest)) {
        results.add("rejected");
        continue;
      }
      highest = w.get("token");
      value = Json.str(w.get("value"));
      results.add("accepted");
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("value", value);
    out.put("highestToken", highest);
    return out;
  }
}
