import java.util.LinkedHashMap;
import java.util.Map;

public class Folder extends Node {
  final Map<String, Node> children = new LinkedHashMap<>();

  Folder(String name) {
    super(name);
  }

  public void add(Node n) {
    n.parent = this;
    children.put(n.name, n);
  }

  public String label() {
    return name + "/";
  }

  /** Total size of the current version of every file below this folder. */
  public long size() {
    long total = 0;
    for (Node c : children.values()) total += c.size();
    return total;
  }
}
