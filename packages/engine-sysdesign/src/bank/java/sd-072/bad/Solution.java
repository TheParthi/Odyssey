// Planted bug: the third replica goes on the writer's rack instead of the second replica's rack.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-072 Rack-aware replica placement (HDFS style): writer, then another rack, then that rack again, then any. */
public final class Solution {
  private final List<String[]> nodes = new ArrayList<>(); // name, rack
  private final List<String[]> chosen = new ArrayList<>();
  private final Set<String> used = new HashSet<>();
  private long replicas;

  /** Takes the first unused node in queue order whose rack is (or, when `same` is false, is not) `rack`; null rack means any. */
  private void take(String rack, boolean same) {
    if (chosen.size() >= replicas) return;
    for (String[] n : nodes) {
      if (used.contains(n[0])) continue;
      if (rack != null && n[1].equals(rack) != same) continue;
      chosen.add(n);
      used.add(n[0]);
      return;
    }
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Solution s = new Solution();
    Map<String, String[]> byName = new LinkedHashMap<>();
    for (Object o : Json.list(in.get("nodes"))) {
      Map<String, Object> n = Json.map(o);
      String[] node = {Json.str(n.get("name")), Json.str(n.get("rack"))};
      s.nodes.add(node);
      if (!byName.containsKey(node[0])) byName.put(node[0], node);
    }
    if (byName.size() != s.nodes.size()) throw new IllegalArgumentException("Node names must be unique");
    String writer = Json.str(in.get("writer"));
    String[] first = byName.get(writer);
    if (first == null) throw new IllegalArgumentException("Writer " + writer + " is not a known node");
    double replicas = Json.num(in.get("replicas"));
    if (replicas != Math.rint(replicas) || replicas < 1 || replicas > s.nodes.size()) throw new IllegalArgumentException("replicas must be between 1 and " + s.nodes.size());
    s.replicas = (long) replicas;
    s.chosen.add(first);
    s.used.add(first[0]);
    s.take(first[1], false);
    if (s.chosen.size() > 1) s.take(first[1], true);
    while (s.chosen.size() < s.replicas) {
      int before = s.chosen.size();
      s.take(null, true);
      if (s.chosen.size() == before) break;
    }
    List<Object> placement = new ArrayList<>();
    Set<String> racks = new HashSet<>();
    for (String[] c : s.chosen) {
      placement.add(c[0]);
      racks.add(c[1]);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("placement", placement);
    out.put("racksUsed", (long) racks.size());
    return out;
  }
}
