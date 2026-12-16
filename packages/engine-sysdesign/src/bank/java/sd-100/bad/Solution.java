// Planted bug: compensations run in the order the steps ran instead of in reverse.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-100 Saga compensation: undo the steps before the failed one in reverse order, skipping steps that cannot be undone. */
public final class Solution {
  private static int rank(String status) {
    return status.equals("done") ? 0 : status.equals("failed") ? 1 : 2;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> steps = new ArrayList<>();
    for (Object raw : Json.list(in.get("steps"))) steps.add(Json.map(raw));
    int failedAt = -1;
    for (int i = 0; i < steps.size(); i++) {
      String status = Json.str(steps.get(i).get("status"));
      if (i > 0) {
        String prev = Json.str(steps.get(i - 1).get("status"));
        if (rank(status) < rank(prev) || (status.equals("failed") && prev.equals("failed")))
          throw new IllegalArgumentException("Step " + Json.str(steps.get(i).get("name")) + " cannot be " + status + " after a " + prev + " step");
      }
    }
    for (int i = 0; i < steps.size(); i++) {
      if (Json.str(steps.get(i).get("status")).equals("failed")) {
        failedAt = i;
        break;
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    List<Object> plan = new ArrayList<>();
    if (failedAt < 0) {
      out.put("outcome", "committed");
      out.put("plan", plan);
      return out;
    }
    for (int i = 0; i < failedAt; i++) {
      Object c = steps.get(i).get("compensate");
      if (c != null) plan.add(c);
    }
    out.put("outcome", "compensated");
    out.put("plan", plan);
    return out;
  }
}
