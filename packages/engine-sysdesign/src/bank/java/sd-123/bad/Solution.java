// Planted bug: a single file is reported as a rewritten group too.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-123 Compact small files: greedily pack consecutive files up to the target size; only groups of two or more are rewritten. */
public final class Solution {
  private final List<Object> groups = new ArrayList<>();
  private long filesAfter;
  private double rewritten;
  private List<Object> cur = new ArrayList<>();
  private double sum;

  private void close() {
    if (cur.isEmpty()) return;
    filesAfter++;
    if (cur.size() >= 1) {
      groups.add(cur);
      rewritten += sum;
    }
    cur = new ArrayList<>();
    sum = 0;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double target = Json.num(in.get("target"));
    List<Object> sizes = Json.list(in.get("sizes"));
    boolean negative = false;
    for (Object s : sizes) if (Json.num(s) < 0) negative = true;
    if (!(target > 0) || negative) throw new IllegalArgumentException("Target must be positive and sizes non-negative");
    Solution c = new Solution();
    for (int i = 0; i < sizes.size(); i++) {
      double s = Json.num(sizes.get(i));
      if (!c.cur.isEmpty() && c.sum + s > target) c.close();
      c.cur.add((long) i);
      c.sum += s;
    }
    c.close();
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("groups", c.groups);
    out.put("filesAfter", c.filesAfter);
    out.put("rewritten", c.rewritten);
    return out;
  }
}
