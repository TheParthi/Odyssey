// Planted bug: a key exactly on a node is given to the next node (> instead of >=).
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-005 Consistent hashing: which keys move when one node leaves the ring. */
public final class Solution {
  private static final class Node {
    final String name;
    final double position;

    Node(String name, double position) {
      this.name = name;
      this.position = position;
    }
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    double ringSize = Json.num(in.get("ringSize"));
    String remove = Json.str(in.get("remove"));
    List<Node> nodes = new ArrayList<>();
    for (Object o : Json.list(in.get("nodes"))) {
      Map<String, Object> n = Json.map(o);
      nodes.add(new Node(Json.str(n.get("name")), position(n.get("position"), ringSize)));
    }
    List<Map<String, Object>> keys = new ArrayList<>();
    for (Object o : Json.list(in.get("keys"))) {
      Map<String, Object> k = Json.map(o);
      position(k.get("position"), ringSize);
      keys.add(k);
    }
    Set<Double> positions = new HashSet<>();
    boolean found = false;
    for (Node n : nodes) {
      positions.add(n.position);
      if (n.name.equals(remove)) found = true;
    }
    if (positions.size() != nodes.size()) throw new IllegalArgumentException("Two nodes share a position");
    if (!found) throw new IllegalArgumentException("No node named " + remove);
    if (nodes.size() < 2) throw new IllegalArgumentException("Removing the only node leaves no owner for any key");
    List<Node> before = new ArrayList<>(nodes);
    before.sort((a, b) -> Double.compare(a.position, b.position));
    List<Node> after = new ArrayList<>();
    for (Node n : before) if (!n.name.equals(remove)) after.add(n);
    List<Map<String, Object>> moves = new ArrayList<>();
    for (Map<String, Object> k : keys) {
      double p = Json.num(k.get("position"));
      String from = owner(before, p);
      String to = owner(after, p);
      if (!from.equals(to)) {
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("key", Json.str(k.get("key")));
        m.put("from", from);
        m.put("to", to);
        moves.add(m);
      }
    }
    moves.sort((a, b) -> ((String) a.get("key")).compareTo((String) b.get("key")));
    return new ArrayList<Object>(moves);
  }

  /** The first node at or clockwise after the position, wrapping past the top. */
  private static String owner(List<Node> sorted, double position) {
    for (Node n : sorted) if (n.position > position) return n.name;
    return sorted.get(0).name;
  }

  private static double position(Object v, double ringSize) {
    double p = v instanceof Number ? ((Number) v).doubleValue() : Double.NaN;
    if (!(p == Math.rint(p) && p >= 0 && p < ringSize)) throw new IllegalArgumentException("Every position must be a whole number from 0 to " + Json.write(Double.valueOf(ringSize - 1)));
    return p;
  }
}
