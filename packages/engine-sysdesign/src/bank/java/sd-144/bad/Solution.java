// Planted bug: slow traces are ranked fastest first.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-144 Tail sampling: keep all errors, then slow traces (slowest first), then a hash-sampled share of the rest, up to a limit. */
public final class Solution {
  private static long fnv1a(String s) {
    long h = 0x811c9dc5L;
    for (int i = 0; i < s.length(); i++) {
      h ^= s.charAt(i);
      h = (h * 0x01000193L) & 0xffffffffL;
    }
    return h;
  }

  private static String id(Map<String, Object> t) {
    return Json.str(t.get("id"));
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double percent = Json.num(in.get("percent"));
    double limit = Json.num(in.get("limit"));
    if (!(percent >= 0 && percent <= 100) || limit < 0) throw new IllegalArgumentException("percent must be 0–100 and limit non-negative");
    double slowMs = Json.num(in.get("slowMs"));
    List<Map<String, Object>> errors = new ArrayList<>();
    List<Map<String, Object>> slow = new ArrayList<>();
    List<Map<String, Object>> sampled = new ArrayList<>();
    for (Object raw : Json.list(in.get("traces"))) {
      Map<String, Object> t = Json.map(raw);
      double ms = Json.num(t.get("ms"));
      if (Json.bool(t.get("error"))) errors.add(t);
      else if (ms >= slowMs) slow.add(t);
      else if (fnv1a(id(t)) % 100 < percent) sampled.add(t);
    }
    errors.sort((a, b) -> id(a).compareTo(id(b)));
    slow.sort((a, b) -> {
      int c = Double.compare(Json.num(a.get("ms")), Json.num(b.get("ms")));
      return c != 0 ? c : id(a).compareTo(id(b));
    });
    sampled.sort((a, b) -> id(a).compareTo(id(b)));
    List<Object> ranked = new ArrayList<>();
    for (Map<String, Object> t : errors) ranked.add(id(t) + " (error)");
    for (Map<String, Object> t : slow) ranked.add(id(t) + " (slow)");
    for (Map<String, Object> t : sampled) ranked.add(id(t) + " (sampled)");
    int keep = (int) Math.min(ranked.size(), Math.floor(limit));
    return new ArrayList<Object>(ranked.subList(0, keep));
  }
}
