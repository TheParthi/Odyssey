// Planted bug: every committed transaction is replayed, whatever its commit time (the target is ignored).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.TreeSet;

/** sd-057 Point-in-time recovery: replay from the base backup only transactions committed at or before the target. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double prev = Json.num(in.get("baseLsn"));
    double target = Json.num(in.get("target"));
    List<Object> wal = Json.list(in.get("wal"));
    Map<String, Double> commitTime = new HashMap<>();
    for (Object o : wal) {
      Map<String, Object> r = Json.map(o);
      double lsn = Json.num(r.get("lsn"));
      if (lsn <= prev) throw new IllegalArgumentException("WAL records must have increasing LSNs after the base backup");
      prev = lsn;
      if (Json.str(r.get("type")).equals("commit")) commitTime.put(Json.str(r.get("txn")), Json.num(r.get("time")));
    }
    TreeMap<String, Object> state = new TreeMap<>();
    for (Object o : Json.list(in.get("base"))) {
      List<Object> kv = Json.list(o);
      state.put(Json.str(kv.get(0)), kv.get(1));
    }
    TreeSet<String> applied = new TreeSet<>();
    for (Object o : wal) {
      Map<String, Object> r = Json.map(o);
      String type = Json.str(r.get("type"));
      String txn = Json.str(r.get("txn"));
      Double at = commitTime.get(txn);
      if (type.equals("commit") || at == null) continue;
      if (type.equals("set")) state.put(Json.str(r.get("key")), r.get("value"));
      else state.remove(Json.str(r.get("key")));
      applied.add(txn);
    }
    List<Object> stateOut = new ArrayList<>();
    for (Map.Entry<String, Object> e : state.entrySet()) {
      List<Object> kv = new ArrayList<>();
      kv.add(e.getKey());
      kv.add(e.getValue());
      stateOut.add(kv);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("state", stateOut);
    out.put("applied", new ArrayList<Object>(applied));
    return out;
  }
}
