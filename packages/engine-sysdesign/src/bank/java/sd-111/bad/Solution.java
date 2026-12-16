// Planted bug: two documents become candidates only if every band matches, not any band.
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-111 MinHash + LSH banding: documents sharing any identical signature band become candidate pairs. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> docs = Json.map(in.get("docs"));
    List<Object> hashes = Json.list(in.get("hashes"));
    double p = Json.num(in.get("p"));
    double bandsD = Json.num(in.get("bands"));
    double rowsD = hashes.size() / bandsD;
    if (!(rowsD == Math.rint(rowsD) && !Double.isInfinite(rowsD)) || rowsD < 1) throw new IllegalArgumentException("The number of hashes must be a multiple of bands");
    int rows = (int) rowsD;
    int bands = (int) bandsD;
    List<String> ids = new ArrayList<>(docs.keySet());
    Collections.sort(ids);
    Map<String, double[]> sig = new LinkedHashMap<>();
    for (String id : ids) {
      double[] s = new double[hashes.size()];
      for (int h = 0; h < hashes.size(); h++) {
        List<Object> ab = Json.list(hashes.get(h));
        double a = Json.num(ab.get(0));
        double b = Json.num(ab.get(1));
        double m = Double.POSITIVE_INFINITY;
        for (Object x : Json.list(docs.get(id))) m = Math.min(m, (a * Json.num(x) + b) % p);
        s[h] = m;
      }
      sig.put(id, s);
    }
    List<Object> out = new ArrayList<>();
    for (int i = 0; i < ids.size(); i++) {
      for (int j = i + 1; j < ids.size(); j++) {
        String x = ids.get(i);
        String y = ids.get(j);
        double[] sx = sig.get(x);
        double[] sy = sig.get(y);
        boolean candidate = true;
        for (int k = 0; k < bands && candidate; k++) {
          boolean same = true;
          for (int r = k * rows; r < (k + 1) * rows; r++) if (sx[r] != sy[r]) same = false;
          candidate = same;
        }
        if (!candidate) continue;
        int agree = 0;
        for (int r = 0; r < sx.length; r++) if (sx[r] == sy[r]) agree++;
        double estimate = (double) agree / sx.length;
        Set<Double> setX = new HashSet<>();
        Set<Double> setY = new HashSet<>();
        for (Object v : Json.list(docs.get(x))) setX.add(Json.num(v));
        for (Object v : Json.list(docs.get(y))) setY.add(Json.num(v));
        int inter = 0;
        for (Double v : setX) if (setY.contains(v)) inter++;
        Set<Double> union = new HashSet<>(setX);
        union.addAll(setY);
        Map<String, Object> pair = new LinkedHashMap<>();
        pair.put("a", x);
        pair.put("b", y);
        pair.put("estimate", round(estimate));
        pair.put("jaccard", round((double) inter / union.size()));
        out.add(pair);
      }
    }
    return out;
  }

  private static double round(double x) {
    return Math.floor(x * 1000 + 0.5) / 1000;
  }
}
