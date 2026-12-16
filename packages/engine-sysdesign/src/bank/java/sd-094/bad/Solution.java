// Planted bug: rows with the same commit time are not ordered by id.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-094 Outbox relay: pick pending rows, oldest commit first, ties by id, at most limit. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object limitRaw = in.get("limit");
    boolean whole = limitRaw instanceof Long || (limitRaw instanceof Double && !Double.isInfinite((Double) limitRaw) && (Double) limitRaw == Math.rint((Double) limitRaw));
    if (!whole || Json.num(limitRaw) < 1) throw new IllegalArgumentException("limit must be a whole number ≥ 1");
    long limit = Json.lng(limitRaw);
    List<Map<String, Object>> pending = new ArrayList<>();
    for (Object raw : Json.list(in.get("rows"))) {
      Map<String, Object> r = Json.map(raw);
      if ("pending".equals(r.get("status"))) pending.add(r);
    }
    pending.sort((a, b) -> {
      int c = Double.compare(Json.num(a.get("at")), Json.num(b.get("at")));
      return c;
    });
    List<Object> batch = new ArrayList<>();
    for (int i = 0; i < pending.size() && i < limit; i++) batch.add(pending.get(i).get("id"));
    return batch;
  }
}
