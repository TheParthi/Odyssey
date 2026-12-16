// Planted bug: a message is delivered once more than maxReceives before dead-lettering (> instead of >=).
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-040 Visibility timeout: a received message hides for a lease; expired leases redeliver; too many receives dead-letter. */
public final class Solution {
  static final class Msg {
    final String id;
    double invisibleUntil = Double.NEGATIVE_INFINITY;
    long receives = 0;
    String holder = null;

    Msg(String id) {
      this.id = id;
    }
  }

  static Msg visible(List<Msg> msgs, double t) {
    for (Msg m : msgs) if (t >= m.invisibleUntil) return m;
    return null;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double timeout = Json.num(in.get("visibilityTimeout"));
    double maxReceives = Json.num(in.get("maxReceives"));
    if (!(timeout > 0) || maxReceives != Math.rint(maxReceives) || maxReceives < 1) throw new IllegalArgumentException("visibilityTimeout must be positive and maxReceives a whole number ≥ 1");
    List<Msg> msgs = new ArrayList<>();
    for (Object id : Json.list(in.get("messages"))) msgs.add(new Msg(Json.str(id)));
    List<Object> dead = new ArrayList<>();
    List<Object> results = new ArrayList<>();
    double last = Double.NEGATIVE_INFINITY;
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      double t = Json.num(o.get("t"));
      if (t < last) throw new IllegalArgumentException("Operations must be in time order");
      last = t;
      String consumer = Json.str(o.get("consumer"));
      Map<String, Object> r = new LinkedHashMap<>();
      if (Json.str(o.get("op")).equals("delete")) {
        String id = Json.str(o.get("id"));
        Msg m = null;
        for (Msg x : msgs) if (x.id.equals(id)) { m = x; break; }
        boolean ok = m != null && consumer.equals(m.holder) && t < m.invisibleUntil;
        if (ok) msgs.remove(m);
        r.put("op", "delete");
        r.put("ok", ok);
        results.add(r);
        continue;
      }
      Msg m = visible(msgs, t);
      while (m != null && m.receives > maxReceives) {
        dead.add(m.id);
        msgs.remove(m);
        m = visible(msgs, t);
      }
      r.put("op", "receive");
      if (m == null) {
        r.put("id", null);
        r.put("receiveCount", 0L);
      } else {
        m.receives++;
        m.holder = consumer;
        m.invisibleUntil = t + timeout;
        r.put("id", m.id);
        r.put("receiveCount", m.receives);
      }
      results.add(r);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("results", results);
    out.put("deadLettered", dead);
    return out;
  }
}
