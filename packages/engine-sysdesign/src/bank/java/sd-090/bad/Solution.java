// Planted bug: storage accepts any write, so a stale fencing token is never rejected.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/** sd-090 Lease lock with fencing tokens: leases expire, and storage rejects writes with a token older than the newest seen. */
public final class Solution {
  private static final class Lease {
    String client;
    double token;
    double until;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double ttl = Json.num(in.get("ttl"));
    if (!(ttl > 0)) throw new IllegalArgumentException("Lease ttl must be positive");
    Lease holder = null;
    long issued = 0;
    double storageMax = 0;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      String op = Json.str(o.get("op"));
      double t = Json.num(o.get("t"));
      String out;
      Lease live = holder != null && t < holder.until ? holder : null;
      if (op.equals("acquire")) {
        if (live != null) out = "busy";
        else {
          issued++;
          holder = new Lease();
          holder.client = Json.str(o.get("client"));
          holder.token = issued;
          holder.until = t + ttl;
          out = "granted " + issued;
        }
      } else if (op.equals("renew")) {
        if (live == null || !live.client.equals(o.get("client")) || live.token != Json.num(o.get("token"))) out = "lost lease";
        else {
          live.until = t + ttl;
          out = "renewed until " + js(live.until);
        }
      } else if (op.equals("release")) {
        if (live != null && live.client.equals(o.get("client")) && live.token == Json.num(o.get("token"))) {
          holder = null;
          out = "released";
        } else out = "not holder";
      } else {
        double token = Json.num(o.get("token"));
        if (token < 0) out = "rejected (stale token " + js(token) + " < " + js(storageMax) + ")";
        else {
          storageMax = token;
          out = "accepted";
        }
      }
      results.add(out);
    }
    return results;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
