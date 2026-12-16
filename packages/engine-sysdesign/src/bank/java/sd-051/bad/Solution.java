// Planted bug: undo runs oldest first instead of newest first.
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-051 WAL recovery: committed transactions are winners; still-active ones are losers, undone newest first. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, String> state = new LinkedHashMap<>();
    Map<String, List<Double>> updates = new HashMap<>();
    Map<Double, Object> rawLsn = new HashMap<>();
    double last = Double.NEGATIVE_INFINITY;
    for (Object o : Json.list(Json.map(input).get("log"))) {
      Map<String, Object> r = Json.map(o);
      double lsn = Json.num(r.get("lsn"));
      if (lsn <= last) throw new IllegalArgumentException("LSNs must increase");
      last = lsn;
      String txn = Json.str(r.get("txn"));
      String type = Json.str(r.get("type"));
      if (type.equals("begin")) {
        state.put(txn, "active");
        continue;
      }
      if (!"active".equals(state.get(txn))) throw new IllegalArgumentException(txn + ": " + type + " at LSN " + Json.write(r.get("lsn")) + " without an active transaction");
      if (type.equals("update")) {
        updates.computeIfAbsent(txn, k -> new ArrayList<>()).add(lsn);
        rawLsn.put(lsn, r.get("lsn"));
      } else {
        state.put(txn, type.equals("commit") ? "committed" : "aborted");
      }
    }
    List<String> winners = new ArrayList<>();
    List<String> losers = new ArrayList<>();
    for (Map.Entry<String, String> e : state.entrySet()) {
      if (e.getValue().equals("committed")) winners.add(e.getKey());
      if (e.getValue().equals("active")) losers.add(e.getKey());
    }
    Collections.sort(winners);
    Collections.sort(losers);
    List<Double> undo = new ArrayList<>();
    for (String t : losers) undo.addAll(updates.getOrDefault(t, new ArrayList<>()));
    undo.sort((a, b) -> Double.compare(a, b));
    List<Object> undoOut = new ArrayList<>();
    for (double l : undo) undoOut.add(rawLsn.get(l));
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("winners", new ArrayList<Object>(winners));
    out.put("losers", new ArrayList<Object>(losers));
    out.put("undo", undoOut);
    return out;
  }
}
