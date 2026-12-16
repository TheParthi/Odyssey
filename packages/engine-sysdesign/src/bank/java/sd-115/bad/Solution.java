// Planted bug: an instance expires only strictly after its lease ends, so it is still listed at the expiry instant.
import java.util.ArrayList;
import java.util.Collections;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-115 Lease-based service registry: instances expire unless they heartbeat within the ttl. */
public final class Solution {
  private static final class Entry {
    String service;
    double until;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double ttl = Json.num(in.get("ttl"));
    if (!(ttl > 0)) throw new IllegalArgumentException("ttl must be positive");
    Map<String, Entry> entries = new LinkedHashMap<>();
    double lastT = Double.NEGATIVE_INFINITY;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      double t = Json.num(o.get("t"));
      String op = Json.str(o.get("op"));
      if (t < lastT) throw new IllegalArgumentException("Operations must be in time order");
      lastT = t;
      for (Iterator<Entry> it = entries.values().iterator(); it.hasNext();) if (t > it.next().until) it.remove();
      String out;
      if (op.equals("register")) {
        Entry e = new Entry();
        e.service = Json.str(o.get("service"));
        e.until = t + ttl;
        entries.put(Json.str(o.get("instance")), e);
        out = "ok";
      } else if (op.equals("heartbeat")) {
        Entry e = entries.get(Json.str(o.get("instance")));
        if (e == null) out = "expired: re-register";
        else {
          e.until = t + ttl;
          out = "ok";
        }
      } else if (op.equals("deregister")) out = entries.remove(Json.str(o.get("instance"))) != null ? "ok" : "unknown";
      else {
        String service = Json.str(o.get("service"));
        List<String> ids = new ArrayList<>();
        for (Map.Entry<String, Entry> kv : entries.entrySet()) if (kv.getValue().service.equals(service)) ids.add(kv.getKey());
        Collections.sort(ids);
        out = ids.isEmpty() ? "none" : String.join(",", ids);
      }
      results.add(out);
    }
    return results;
  }
}
