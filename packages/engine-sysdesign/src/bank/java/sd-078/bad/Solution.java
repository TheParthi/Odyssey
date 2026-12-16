// Planted bug: ELECTION messages are counted only to live nodes, not to every higher node.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** sd-078 Bully election: each starter messages every higher node; live ones answer OK and start their own. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> rawNodes = Json.list(in.get("nodes"));
    TreeSet<Double> nodeSet = new TreeSet<>();
    for (Object n : rawNodes) nodeSet.add(Json.num(n));
    if (nodeSet.size() != rawNodes.size()) throw new IllegalArgumentException("Node ids must be unique");
    Set<Double> alive = new HashSet<>();
    for (Object a : Json.list(in.get("alive"))) {
      double x = Json.num(a);
      if (!alive.add(x)) continue;
      if (!nodeSet.contains(x)) throw new IllegalArgumentException("Alive node " + Json.write(a) + " is not in the cluster");
    }
    double initiator = Json.num(in.get("initiator"));
    if (!alive.contains(initiator)) throw new IllegalArgumentException("The initiator must be alive");
    long election = 0;
    long ok = 0;
    double leader = initiator;
    Set<Double> started = new HashSet<>();
    TreeSet<Double> pending = new TreeSet<>();
    pending.add(initiator);
    while (!pending.isEmpty()) {
      double s = pending.pollFirst();
      if (started.contains(s)) continue;
      started.add(s);
      List<Double> answering = new ArrayList<>();
      for (double n : nodeSet.tailSet(s, false)) {
        if (alive.contains(n)) {
          election++;
          answering.add(n);
        }
      }
      ok += answering.size();
      if (answering.isEmpty()) leader = s;
      for (double n : answering) if (!started.contains(n)) pending.add(n);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("leader", leader);
    out.put("electionMessages", election);
    out.put("okMessages", ok);
    out.put("coordinatorMessages", (long) alive.size() - 1);
    return out;
  }
}
