// Planted bug: transactions still active at snapshot time are treated as committed when their status says committed.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-053 MVCC visibility: a version is visible when its creator is seen committed (or is me) and its deleter is not. */
public final class Solution {
  private final Map<String, Object> status;
  private final double xmax;
  private final Set<Double> active = new HashSet<>();

  private Solution(Map<String, Object> in) {
    Map<String, Object> snapshot = Json.map(in.get("snapshot"));
    this.status = Json.map(in.get("status"));
    this.xmax = Json.num(snapshot.get("xmax"));
    for (Object a : Json.list(snapshot.get("active"))) active.add(Json.num(a));
  }

  private boolean seenCommitted(Object raw) {
    double x = Json.num(raw);
    Object s = status.get(Json.write(raw));
    if (s == null) throw new IllegalArgumentException("Unknown transaction " + Json.write(raw));
    return Json.str(s).equals("committed") && x < xmax;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Solution s = new Solution(in);
    double me = Json.num(in.get("me"));
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("versions"))) {
      Map<String, Object> v = Json.map(o);
      boolean created = Json.num(v.get("xmin")) == me || s.seenCommitted(v.get("xmin"));
      Object xmaxRaw = v.get("xmax");
      boolean deleted = xmaxRaw != null && (Json.num(xmaxRaw) == me || s.seenCommitted(xmaxRaw));
      if (created && !deleted) out.add(Json.str(v.get("id")));
    }
    return out;
  }
}
