// Planted bug: conflicts are checked against the partitions the writer writes, not the ones it read.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-126 Lakehouse optimistic commits: a writer conflicts if any commit after its read version touched a partition it read. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<List<Object>> log = new ArrayList<>();
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(in.get("attempts"))) {
      Map<String, Object> a = Json.map(raw);
      String writer = Json.str(a.get("writer"));
      double readVersion = Json.num(a.get("readVersion"));
      int current = log.size();
      if (readVersion < 0 || readVersion > current) throw new IllegalArgumentException(writer + " read version " + js(readVersion) + " which does not exist");
      List<Object> reads = Json.list(a.get("writes"));
      String result = null;
      for (int v = (int) readVersion + 1; v <= current && result == null; v++) {
        for (Object p : log.get(v - 1)) {
          if (reads.contains(p)) {
            result = "conflict with " + v;
            break;
          }
        }
      }
      if (result == null) {
        log.add(Json.list(a.get("writes")));
        result = "committed " + log.size();
      }
      out.add(result);
    }
    return out;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
