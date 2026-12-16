import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-061 Cross-shard top-k: k-way merge of per-shard sorted lists (higher score first, ties by id). */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double k = Json.num(in.get("k"));
    if (k != Math.rint(k) || k < 1) throw new IllegalArgumentException("k must be a whole number ≥ 1");
    List<List<Object>> shards = new ArrayList<>();
    for (Object o : Json.list(in.get("shards"))) shards.add(Json.list(o));
    Set<String> seen = new HashSet<>();
    for (int s = 0; s < shards.size(); s++) {
      List<Object> list = shards.get(s);
      for (int i = 0; i < list.size(); i++) {
        Map<String, Object> r = Json.map(list.get(i));
        String id = Json.str(r.get("id"));
        if (!seen.add(id)) throw new IllegalArgumentException("id " + id + " appears on two shards");
        if (i > 0 && Json.num(r.get("score")) > Json.num(Json.map(list.get(i - 1)).get("score"))) throw new IllegalArgumentException("shard " + s + " is not sorted by score");
      }
    }
    int[] pos = new int[shards.size()];
    List<Object> out = new ArrayList<>();
    while (out.size() < k) {
      int best = -1;
      for (int s = 0; s < shards.size(); s++) {
        if (pos[s] >= shards.get(s).size()) continue;
        Map<String, Object> cand = Json.map(shards.get(s).get(pos[s]));
        if (best < 0) {
          best = s;
          continue;
        }
        Map<String, Object> cur = Json.map(shards.get(best).get(pos[best]));
        double cs = Json.num(cand.get("score"));
        double us = Json.num(cur.get("score"));
        if (cs > us || (cs == us && Json.str(cand.get("id")).compareTo(Json.str(cur.get("id"))) < 0)) best = s;
      }
      if (best < 0) break;
      Map<String, Object> r = new LinkedHashMap<>(Json.map(shards.get(best).get(pos[best])));
      r.put("shard", (long) best);
      out.add(r);
      pos[best]++;
    }
    return out;
  }
}
