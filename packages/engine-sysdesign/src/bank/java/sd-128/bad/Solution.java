// Planted bug: the bucket hashes only the user, so every flag shares the same users.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-128 Sticky feature-flag buckets: hash flag:user to a bucket 0–99; raising the rollout only adds users, never removes them. */
public final class Solution {
  private static long fnv1a(String s) {
    long h = 0x811c9dc5L;
    for (int i = 0; i < s.length(); i++) {
      h ^= s.charAt(i);
      h = (h * 0x01000193L) & 0xffffffffL;
    }
    return h;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double before = Json.num(in.get("rolloutBefore"));
    double after = Json.num(in.get("rolloutAfter"));
    for (double p : new double[] {before, after}) if (!(p >= 0 && p <= 100)) throw new IllegalArgumentException("rollout must be a percentage 0 … 100");
    String flag = Json.str(in.get("flag"));
    List<Object> buckets = new ArrayList<>();
    List<Object> onBefore = new ArrayList<>();
    List<Object> onAfter = new ArrayList<>();
    List<Object> turnedOff = new ArrayList<>();
    for (Object u : Json.list(in.get("users"))) {
      String user = Json.str(u);
      long bucket = fnv1a(user) % 100;
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("user", user);
      row.put("bucket", bucket);
      buckets.add(row);
      if (bucket < before) onBefore.add(user);
      if (bucket < after) onAfter.add(user);
    }
    for (Object u : onBefore) if (!onAfter.contains(u)) turnedOff.add(u);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("buckets", buckets);
    out.put("onBefore", onBefore);
    out.put("onAfter", onAfter);
    out.put("turnedOff", turnedOff);
    return out;
  }
}
