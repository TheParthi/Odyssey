// Planted bug: reads ignore the session floor: any replica may serve them (no read-your-writes).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** sd-071 Session-consistent replica reads: a read goes to the least-used replica caught up to the session's floor. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<String> replicas = new ArrayList<>();
    for (Object r : Json.list(in.get("replicas"))) replicas.add(Json.str(r));
    long primary = 0;
    Map<String, Double> applied = new HashMap<>();
    Map<String, Long> reads = new HashMap<>();
    for (String r : replicas) {
      applied.put(r, 0.0);
      reads.put(r, 0L);
    }
    Map<String, Double> floor = new HashMap<>();
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      String op = Json.str(o.get("op"));
      String result;
      if (op.equals("write")) {
        primary++;
        floor.put(Json.str(o.get("session")), (double) primary);
        result = "write@" + primary;
      } else if (op.equals("replicate")) {
        String replica = Json.str(o.get("replica"));
        Double cur = applied.get(replica);
        if (cur == null) throw new IllegalArgumentException("Unknown replica " + replica);
        double lsn = Json.num(o.get("lsn"));
        if (lsn < cur || lsn > primary) throw new IllegalArgumentException("Replica " + replica + " cannot move to LSN " + Json.write(o.get("lsn")));
        applied.put(replica, lsn);
        result = replica + "@" + Json.write(o.get("lsn"));
      } else {
        String session = Json.str(o.get("session"));
        double need = floor.getOrDefault(session, 0.0);
        String pick = null;
        for (String r : replicas) {
          if (pick == null || reads.get(r) < reads.get(pick) || (reads.get(r).equals(reads.get(pick)) && r.compareTo(pick) < 0)) pick = r;
        }
        if (pick == null) {
          result = "primary";
          floor.put(session, (double) primary);
        } else {
          reads.put(pick, reads.get(pick) + 1);
          floor.put(session, Math.max(need, applied.get(pick)));
          result = pick;
        }
      }
      out.add(result);
    }
    return out;
  }
}
