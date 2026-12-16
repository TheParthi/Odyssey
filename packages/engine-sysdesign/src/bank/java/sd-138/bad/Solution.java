// Planted bug: the drain is applied before new lines are accepted, so the buffer frees room too early.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-138 Log shipper back-pressure: a bounded buffer drained per tick; drop-new loses overflow, block keeps it as an application backlog. */
public final class Solution {
  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object capRaw = in.get("capacity");
    Object drainRaw = in.get("drain");
    if (!isWhole(capRaw) || Json.num(capRaw) < 1 || !isWhole(drainRaw) || Json.num(drainRaw) < 0) throw new IllegalArgumentException("capacity ≥ 1 and drain ≥ 0 are required");
    Object policy = in.get("policy");
    if (!"drop-new".equals(policy) && !"block".equals(policy)) throw new IllegalArgumentException("Unknown policy");
    boolean drop = "drop-new".equals(policy);
    long capacity = Json.lng(capRaw);
    long drain = Json.lng(drainRaw);
    long buffer = 0, backlog = 0, dropped = 0, maxBuffer = 0;
    List<Object> perTick = new ArrayList<>();
    for (Object raw : Json.list(in.get("produced"))) {
      if (!isWhole(raw) || Json.num(raw) < 0) throw new IllegalArgumentException("Produced counts must be whole numbers ≥ 0");
      long offered = Json.lng(raw) + backlog;
      buffer -= Math.min(buffer, drain);
      long accepted = Math.min(offered, capacity - buffer);
      if (drop) {
        dropped += offered - accepted;
        backlog = 0;
      } else backlog = offered - accepted;
      buffer += accepted;
      maxBuffer = Math.max(maxBuffer, buffer);
      perTick.add(buffer);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("perTick", perTick);
    out.put("maxBuffer", maxBuffer);
    out.put("dropped", dropped);
    out.put("backlog", backlog);
    return out;
  }
}
