/** Composite: folders and files share a name, a parent and a path. */
public abstract class Node {
  Folder parent = null;
  final String name;

  Node(String name) {
    this.name = name;
  }

  public String path() {
    return parent == null ? "" : parent.path() + "/" + name;
  }

  /** The first path segment names the owner: /ana/... belongs to ana. */
  public String owner() {
    String p = path();
    if (p.isEmpty()) return "";
    int next = p.indexOf('/', 1);
    return next < 0 ? p.substring(1) : p.substring(1, next);
  }

  public abstract String label();

  /** Bytes taken by the current content below (or of) this node. */
  public abstract long size();
}
