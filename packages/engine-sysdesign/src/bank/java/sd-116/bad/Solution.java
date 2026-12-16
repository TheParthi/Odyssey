// Planted bug: a lost ack is treated like a success, so the checkpoint advances past an unacknowledged batch.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-116 Log-shipping sidecar: advance the checkpoint only on an acknowledged batch; a lost ack means the batch is resent (at-least-once). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object batchRaw = in.get("batch");
    boolean whole = batchRaw instanceof Long || (batchRaw instanceof Double && !Double.isInfinite((Double) batchRaw) && (Double) batchRaw == Math.rint((Double) batchRaw));
    if (!whole || Json.num(batchRaw) < 1) throw new IllegalArgumentException("Batch size must be a positive integer");
    long batch = Json.lng(batchRaw);
    long lines = Json.lng(in.get("lines"));
    List<Object> outcomes = Json.list(in.get("outcomes"));
    long checkpoint = 0;
    long delivered = 0;
    long duplicates = 0;
    Set<Long> seen = new HashSet<>();
    List<Object> log = new ArrayList<>();
    for (int attempt = 0; checkpoint < lines; attempt++) {
      long from = checkpoint + 1;
      long to = Math.min(lines, checkpoint + batch);
      String outcome = attempt < outcomes.size() ? Json.str(outcomes.get(attempt)) : "ok";
      if (!outcome.equals("fail")) {
        for (long i = from; i <= to; i++) {
          delivered++;
          if (!seen.add(i)) duplicates++;
        }
      }
      if (!outcome.equals("fail")) checkpoint = to;
      log.add(from + "-" + to + " " + outcome);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("log", log);
    out.put("delivered", delivered);
    out.put("duplicates", duplicates);
    out.put("checkpoint", checkpoint);
    return out;
  }
}
