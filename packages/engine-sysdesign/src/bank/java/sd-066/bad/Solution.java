// Planted bug: range partitioning rounds the shard index instead of flooring it.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-066 Resharding moves: compare each key's shard before and after, under modulo or range partitioning. */
public final class Solution {
  private final boolean modulo;
  private final double space;

  private Solution(boolean modulo, double space) {
    this.modulo = modulo;
    this.space = space;
  }

  private double shardOf(Object raw, double n) {
    double k = Json.num(raw);
    if (modulo) return k % n;
    if (k < 0 || k >= space) throw new IllegalArgumentException("Key " + Json.write(raw) + " is outside the key space");
    return Math.round((k * n) / space);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double from = Json.num(in.get("from"));
    double to = Json.num(in.get("to"));
    if (from != Math.rint(from) || to != Math.rint(to) || from < 1 || to < 1) throw new IllegalArgumentException("Shard counts must be positive integers");
    double space = in.get("space") == null ? 0 : Json.num(in.get("space"));
    boolean modulo = Json.str(in.get("scheme")).equals("modulo");
    if (!modulo && Json.str(in.get("scheme")).equals("range") && space < 1) throw new IllegalArgumentException("Range partitioning needs a key space");
    Solution s = new Solution(modulo, space);
    List<Object> keys = Json.list(in.get("keys"));
    List<Object> moved = new ArrayList<>();
    for (Object k : keys) if (s.shardOf(k, from) != s.shardOf(k, to)) moved.add(k);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("moved", (long) moved.size());
    out.put("fraction", keys.isEmpty() ? 0.0 : (double) moved.size() / keys.size());
    out.put("movedKeys", moved);
    return out;
  }
}
