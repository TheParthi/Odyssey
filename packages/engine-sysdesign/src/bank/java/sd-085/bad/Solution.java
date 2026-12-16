// Planted bug: an entry from an older term is committed just by counting replicas.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-085 Raft commit index: the highest index on a majority whose entry is from the current term. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> terms = Json.list(in.get("terms"));
    long last = terms.size();
    List<Double> match = new ArrayList<>();
    match.add((double) last);
    for (Object raw : Json.list(in.get("followerMatch"))) {
      double m = Json.num(raw);
      if (!isWhole(raw) || m < 0 || m > last) throw new IllegalArgumentException("matchIndex " + fmt(m) + " must be between 0 and " + last);
      match.add(m);
    }
    Object ciRaw = in.get("commitIndex");
    if (!isWhole(ciRaw) || Json.num(ciRaw) < 0 || Json.num(ciRaw) > last) throw new IllegalArgumentException("commitIndex must be within the log");
    long commitIndex = Json.lng(ciRaw);
    double currentTerm = Json.num(in.get("currentTerm"));
    List<Double> sorted = new ArrayList<>(match);
    sorted.sort((a, b) -> Double.compare(b, a));
    double majorityMatch = sorted.get(match.size() / 2);
    Map<String, Object> out = new LinkedHashMap<>();
    for (long n = last; n > commitIndex; n--) {
      int count = 0;
      for (double m : match) if (m >= n) count++;
      double term = Json.num(terms.get((int) n - 1));
      boolean majority = count * 2 > match.size();
      if (majority) {
        out.put("commitIndex", n);
        out.put("majorityMatch", majorityMatch);
        return out;
      }
    }
    out.put("commitIndex", commitIndex);
    out.put("majorityMatch", majorityMatch);
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  private static String fmt(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
