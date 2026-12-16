// Planted bug: tombstones are dropped at every level, not only the bottommost one.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-054 SSTable compaction: newer tables win; tombstones are dropped only at the bottommost level. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    boolean bottommost = Json.bool(in.get("bottommost"));
    TreeMap<String, Object> latest = new TreeMap<>();
    long overwritten = 0;
    List<Object> tables = Json.list(in.get("tables"));
    for (int i = 0; i < tables.size(); i++) {
      List<Object> t = Json.list(tables.get(i));
      for (int j = 1; j < t.size(); j++) {
        String prev = Json.str(Json.list(t.get(j - 1)).get(0));
        if (prev.compareTo(Json.str(Json.list(t.get(j)).get(0))) >= 0) throw new IllegalArgumentException("Table " + i + " must be sorted with unique keys");
      }
      for (Object e : t) {
        List<Object> kv = Json.list(e);
        String k = Json.str(kv.get(0));
        if (latest.containsKey(k)) overwritten++;
        latest.put(k, kv.get(1));
      }
    }
    long dropped = 0;
    List<Object> entries = new ArrayList<>();
    for (Map.Entry<String, Object> e : latest.entrySet()) {
      if (e.getValue() == null) {
        dropped++;
        continue;
      }
      List<Object> kv = new ArrayList<>();
      kv.add(e.getKey());
      kv.add(e.getValue());
      entries.add(kv);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("entries", entries);
    out.put("overwritten", overwritten);
    out.put("droppedTombstones", dropped);
    return out;
  }
}
