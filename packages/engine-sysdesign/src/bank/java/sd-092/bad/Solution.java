// Planted bug: a prepare with the same number as the promise is promised again (>= instead of >).
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-092 Paxos acceptor: promise only higher numbers, accept at or above the promise, and lose it all on a non-durable restart. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    boolean durable = Json.bool(in.get("durable"));
    long promised = 0;
    long acceptedN = 0;
    String acceptedV = null;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("msgs"))) {
      Map<String, Object> m = Json.map(raw);
      String type = Json.str(m.get("type"));
      String out;
      if (type.equals("restart")) {
        if (!durable) {
          promised = 0;
          acceptedV = null;
          out = "restarted (state lost)";
        } else out = "restarted";
      } else {
        Object nRaw = m.get("n");
        boolean whole = nRaw instanceof Long || (nRaw instanceof Double && !Double.isInfinite((Double) nRaw) && (Double) nRaw == Math.rint((Double) nRaw));
        if (!whole || Json.num(nRaw) < 1) throw new IllegalArgumentException("Proposal numbers must be positive integers");
        long n = Json.lng(nRaw);
        if (type.equals("prepare")) {
          if (n >= promised) {
            promised = n;
            out = "promise " + n + ", " + (acceptedV == null ? "none" : "prior " + acceptedN + ":" + acceptedV);
          } else out = "nack (promised " + promised + ")";
        } else if (n >= promised) {
          promised = n;
          acceptedN = n;
          acceptedV = Json.str(m.get("v"));
          out = "accepted " + n + ":" + acceptedV;
        } else out = "nack (promised " + promised + ")";
      }
      results.add(out);
    }
    return results;
  }
}
