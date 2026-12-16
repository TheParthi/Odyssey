// Planted bug: a transaction with missing outcomes is classified by the outcomes it has.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-097 Transaction audit: classify each transaction as committed, aborted, mixed (atomicity broken) or incomplete. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> txns = new ArrayList<>();
    Map<String, Map<String, String>> outcomes = new HashMap<>();
    for (Object raw : Json.list(in.get("txns"))) {
      Map<String, Object> t = Json.map(raw);
      txns.add(t);
      outcomes.put(Json.str(t.get("id")), new HashMap<String, String>());
    }
    for (Object raw : Json.list(in.get("records"))) {
      Map<String, Object> r = Json.map(raw);
      String txn = Json.str(r.get("txn"));
      String participant = Json.str(r.get("participant"));
      String outcome = Json.str(r.get("outcome"));
      Map<String, String> m = outcomes.get(txn);
      if (m == null) throw new IllegalArgumentException("Record for unknown transaction " + txn);
      String prev = m.get(participant);
      if (prev != null && !prev.equals(outcome)) throw new IllegalArgumentException("Conflicting records for " + txn + "/" + participant);
      m.put(participant, outcome);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    for (String k : new String[] {"committed", "aborted", "mixed", "incomplete"}) out.put(k, new ArrayList<Object>());
    txns.sort((a, b) -> Json.str(a.get("id")).compareTo(Json.str(b.get("id"))));
    for (Map<String, Object> t : txns) {
      String id = Json.str(t.get("id"));
      Map<String, String> m = outcomes.get(id);
      Set<String> seen = new HashSet<>();
      int missing = 0;
      for (Object p : Json.list(t.get("participants"))) {
        String o = m.get(Json.str(p));
        if (o == null) missing++;
        else seen.add(o);
      }
      String cls = seen.size() > 1 ? "mixed" : seen.contains("commit") ? "committed" : "aborted";
      Json.list(out.get(cls)).add(id);
    }
    return out;
  }
}
