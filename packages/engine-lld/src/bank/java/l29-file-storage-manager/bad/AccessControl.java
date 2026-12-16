// Planted bug: the access check ignores the role, so a view grant also lets the user write and delete.
import java.util.HashMap;
import java.util.IdentityHashMap;
import java.util.Map;

public class AccessControl {
  /** What a caller needs to do with a node. */
  enum Access { READ, WRITE }

  private final Map<Node, Map<String, String>> grants = new IdentityHashMap<>();

  public void grant(Node node, String user, String role) {
    Map<String, String> m = grants.get(node);
    if (m == null) {
      m = new HashMap<>();
      grants.put(node, m);
    }
    m.put(user, role);
  }

  /** Grants are inherited: the strongest grant on the node or any ancestor counts. */
  public boolean can(String user, Node node, Access need) {
    if (node.owner().equals(user)) return true;
    String best = null;
    for (Node n = node; n != null; n = n.parent) {
      Map<String, String> m = grants.get(n);
      String r = m == null ? null : m.get(user);
      if ("edit".equals(r)) best = "edit";
      else if ("view".equals(r) && best == null) best = "view";
    }
    return best != null;
  }
}
