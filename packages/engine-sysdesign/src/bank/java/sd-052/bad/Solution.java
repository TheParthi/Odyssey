// Planted bug: a key recreated after expiry restarts at version 1 instead of continuing its history.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** sd-052 Versioned KV with TTL and CAS: versions never repeat for a key, even after expiry or delete. */
public final class Solution {
  static final class Entry {
    final String value;
    final long version;
    final Double expiresAt;

    Entry(String value, long version, Double expiresAt) {
      this.value = value;
      this.version = version;
      this.expiresAt = expiresAt;
    }
  }

  public static Object solve(Object input) {
    Map<String, Entry> live = new HashMap<>();
    Map<String, Long> lastVersion = new HashMap<>();
    double lastT = Double.NEGATIVE_INFINITY;
    List<Object> out = new ArrayList<>();
    for (Object raw : Json.list(Json.map(input).get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      double t = Json.num(o.get("t"));
      if (t < lastT) throw new IllegalArgumentException("Operations must be in time order");
      lastT = t;
      String key = Json.str(o.get("key"));
      String op = Json.str(o.get("op"));
      Entry e = live.get(key);
      if (e != null && e.expiresAt != null && t >= e.expiresAt) {
        live.remove(key);
        e = null;
      }
      long have = e == null ? 0 : e.version;
      String result;
      if (op.equals("get")) {
        result = e == null ? "null" : e.value + "@v" + e.version;
      } else if (op.equals("delete")) {
        live.remove(key);
        result = e == null ? "noop" : "deleted";
      } else if (op.equals("cas") && have != Json.num(o.get("expect"))) {
        result = "conflict v" + have;
      } else {
        long version = have + 1;
        lastVersion.put(key, version);
        Double expiresAt;
        if (op.equals("put")) expiresAt = o.get("ttl") == null ? null : t + Json.num(o.get("ttl"));
        else expiresAt = e == null ? null : e.expiresAt;
        live.put(key, new Entry(Json.str(o.get("value")), version, expiresAt));
        result = op.equals("put") ? "v" + version : "ok v" + version;
      }
      out.add(result);
    }
    return out;
  }
}
