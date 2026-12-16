// Planted bug: a receive takes the larger clock but forgets to tick (+1).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** sd-082 Lamport clocks: tick on local and send, max(own, stamp) + 1 on receive. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Long> clock = new HashMap<>();
    Map<String, Long> sent = new HashMap<>();
    List<Object> stamps = new ArrayList<>();
    for (Object raw : Json.list(in.get("events"))) {
      Map<String, Object> e = Json.map(raw);
      String proc = Json.str(e.get("proc"));
      String type = Json.str(e.get("type"));
      long c = clock.containsKey(proc) ? clock.get(proc) : 0L;
      long t;
      if (type.equals("recv")) {
        String msg = Json.str(e.get("msg"));
        Long ts = sent.get(msg);
        if (ts == null) throw new IllegalArgumentException(proc + " receives " + msg + ", which was never sent");
        t = Math.max(c, ts);
      } else {
        t = c + 1;
        if (type.equals("send")) {
          String msg = Json.str(e.get("msg"));
          if (sent.containsKey(msg)) throw new IllegalArgumentException("Message " + msg + " is sent twice");
          sent.put(msg, t);
        }
      }
      clock.put(proc, t);
      stamps.add(t);
    }
    Map<String, Object> clocks = new LinkedHashMap<>();
    for (Map.Entry<String, Long> kv : new TreeMap<>(clock).entrySet()) clocks.put(kv.getKey(), kv.getValue());
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("stamps", stamps);
    out.put("clocks", clocks);
    return out;
  }
}
