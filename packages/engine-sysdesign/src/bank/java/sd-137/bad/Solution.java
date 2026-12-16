// Planted bug: the rank is rounded down instead of up.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-137 Nearest-rank percentiles: rank = ceil(p/100 × n) in the sorted values; compare with the mean. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> values = Json.list(in.get("values"));
    int n = values.size();
    if (n == 0) throw new IllegalArgumentException("No values");
    List<Double> sorted = new ArrayList<>();
    for (Object v : values) sorted.add(Json.num(v));
    sorted.sort(null);
    List<Object> percentiles = new ArrayList<>();
    for (Object raw : Json.list(in.get("ps"))) {
      double p = Json.num(raw);
      if (!(p > 0 && p <= 100)) throw new IllegalArgumentException("Each percentile must be in (0, 100]");
      long rank = Math.max(1, (long) Math.floor((p / 100) * n));
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("p", raw);
      row.put("rank", rank);
      row.put("value", sorted.get((int) rank - 1));
      percentiles.add(row);
    }
    double sum = 0;
    for (double v : sorted) sum += v;
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("percentiles", percentiles);
    out.put("mean", sum / n);
    return out;
  }
}
