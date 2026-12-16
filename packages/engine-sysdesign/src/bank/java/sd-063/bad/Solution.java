// Planted bug: the hottest shard is the one with the most keys, not the most requests.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-063 Hash shard load: hash mod n per key; balanced key counts can still hide a hot shard. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double nRaw = Json.num(in.get("shards"));
    if (nRaw != Math.rint(nRaw) || nRaw < 1) throw new IllegalArgumentException("shards must be a whole number ≥ 1");
    int n = (int) nRaw;
    long[] keys = new long[n];
    double[] reqs = new double[n];
    double total = 0;
    String hotKey = null;
    double hotReq = 0;
    for (Object o : Json.list(in.get("keys"))) {
      Map<String, Object> k = Json.map(o);
      String key = Json.str(k.get("key"));
      double hash = Json.num(k.get("hash"));
      if (hash != Math.rint(hash) || hash < 0 || hash > 4294967295.0) throw new IllegalArgumentException(key + ": hash must be an unsigned 32-bit integer");
      double requests = Json.num(k.get("requests"));
      if (!(requests >= 0)) throw new IllegalArgumentException(key + ": requests must not be negative");
      int shard = (int) ((long) hash % n);
      keys[shard]++;
      reqs[shard] += requests;
      total += requests;
      if (hotKey == null || requests > hotReq) {
        hotKey = key;
        hotReq = requests;
      }
    }
    int hottest = 0;
    for (int i = 0; i < n; i++) if (keys[i] > keys[hottest]) hottest = i;
    double mean = total / n;
    List<Object> keysOut = new ArrayList<>();
    List<Object> reqsOut = new ArrayList<>();
    for (int i = 0; i < n; i++) {
      keysOut.add(keys[i]);
      reqsOut.add(reqs[i]);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("keysPerShard", keysOut);
    out.put("requestsPerShard", reqsOut);
    out.put("hottestShard", (long) hottest);
    out.put("imbalance", mean == 0 ? 1.0 : reqs[hottest] / mean);
    if (hotKey == null || total == 0) {
      out.put("hottestKey", null);
    } else {
      Map<String, Object> hk = new LinkedHashMap<>();
      hk.put("key", hotKey);
      hk.put("share", hotReq / total);
      out.put("hottestKey", hk);
    }
    return out;
  }
}
