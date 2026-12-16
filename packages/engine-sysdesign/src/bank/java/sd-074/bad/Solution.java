// Planted bug: storage overhead is computed as m / k (parity only) instead of (k + m) / k.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-074 Erasure-coded stripe health: k data + m parity fragments; more than m lost means the stripe is lost. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double k = Json.num(in.get("k"));
    double m = Json.num(in.get("m"));
    if (k != Math.rint(k) || m != Math.rint(m) || k < 1 || m < 0) throw new IllegalArgumentException("k must be ≥ 1 and m ≥ 0, whole numbers");
    Map<String, Object> counts = new LinkedHashMap<>();
    for (String h : new String[] {"healthy", "degraded", "at-risk", "lost"}) counts.put(h, 0L);
    List<Object> health = new ArrayList<>();
    List<Object> stripes = Json.list(in.get("stripes"));
    long n = (long) (k + m);
    for (int i = 0; i < stripes.size(); i++) {
      List<Object> s = Json.list(stripes.get(i));
      if (s.size() != n) throw new IllegalArgumentException("Stripe " + i + " has " + s.size() + " fragments, expected " + n);
      long lost = 0;
      for (Object ok : s) if (!Json.bool(ok)) lost++;
      String h = lost == 0 ? "healthy" : lost > m ? "lost" : lost == m ? "at-risk" : "degraded";
      counts.put(h, (Long) counts.get(h) + 1);
      health.add(h);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("health", health);
    out.put("storageOverhead", m / k);
    out.put("counts", counts);
    return out;
  }
}
