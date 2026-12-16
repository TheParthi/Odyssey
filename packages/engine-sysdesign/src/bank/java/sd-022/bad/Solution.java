// Planted bug: a key is still remembered at exactly its expiry time (<= instead of <).
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-022 Idempotency keys: replay a remembered response, refuse a reused key with a new body, forget after retention. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double retention = Json.num(in.get("retentionSeconds"));
    if (!(retention > 0)) throw new IllegalArgumentException("retentionSeconds must be positive");
    Map<String, String[]> store = new HashMap<>(); // key -> body, response
    Map<String, Double> expires = new HashMap<>();
    long processed = 0;
    double last = Double.NEGATIVE_INFINITY;
    List<Object> out = new ArrayList<>();
    for (Object o : Json.list(in.get("requests"))) {
      Map<String, Object> r = Json.map(o);
      double at = Json.num(r.get("at"));
      if (at < last) throw new IllegalArgumentException("Requests must be in time order");
      last = at;
      String key = Json.str(r.get("key"));
      if (key.trim().isEmpty()) throw new IllegalArgumentException("Every request needs an idempotency key");
      String body = Json.str(r.get("body"));
      String[] seen = store.get(key);
      Map<String, Object> outcome = new LinkedHashMap<>();
      if (seen != null && at <= expires.get(key)) {
        if (!seen[0].equals(body)) {
          outcome.put("result", "conflict");
        } else {
          outcome.put("result", "replayed");
          outcome.put("response", seen[1]);
        }
      } else {
        processed++;
        String response = "charge-" + processed;
        store.put(key, new String[] {body, response});
        expires.put(key, at + retention);
        outcome.put("result", "processed");
        outcome.put("response", response);
      }
      out.add(outcome);
    }
    return out;
  }
}
