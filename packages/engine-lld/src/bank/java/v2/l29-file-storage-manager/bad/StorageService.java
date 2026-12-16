// Planted bug: dropped versions are removed from the file but their chunks are never released, so storage leaks.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class StorageService {
  private static final int KEEP_VERSIONS = 10;

  private final Folder root = new Folder("");
  private final ChunkStore store = new ChunkStore();
  private final AccessControl acl = new AccessControl();
  private final Map<String, Long> quotas = new HashMap<>();

  public String setQuota(String user, long bytes, boolean whole) {
    if (!whole || bytes < 0) throw new IllegalArgumentException("Quota must be a whole number of bytes");
    quotas.put(user, bytes);
    return user + " quota " + bytes + " bytes";
  }

  public String mkdir(String user, String path) {
    Location loc = locate(path);
    if (loc.parent.children.containsKey(loc.name)) throw new IllegalArgumentException("Already exists: " + path);
    if (!acl.can(user, loc.parent, AccessControl.Access.WRITE)) return "refused: " + user + " cannot write " + loc.parent.path();
    loc.parent.add(new Folder(loc.name));
    return "created " + path;
  }

  public String upload(String user, String path, String content) {
    Location loc = locate(path);
    Node existing = loc.parent.children.get(loc.name);
    if (existing instanceof Folder) throw new IllegalArgumentException(path + " is a folder");
    Node target = existing != null ? existing : loc.parent;
    if (!acl.can(user, target, AccessControl.Access.WRITE)) return "refused: " + user + " cannot write " + target.path();
    FileNode file = existing instanceof FileNode ? (FileNode) existing : new FileNode(loc.name);
    return addVersion(file, loc.parent, ChunkStore.split(content), content.length(), "");
  }

  /** version: the 1-based index, or -1 when the script's value is not a valid index; text is how JS prints it. */
  public String read(String user, String path, Long version, String versionText) {
    FileNode file = file(path);
    if (!acl.can(user, file, AccessControl.Access.READ)) return "refused: " + user + " cannot read " + path;
    Version v = versionText == null ? file.current() : at(file, version);
    if (v == null) return "refused: " + path + " has no version " + versionText;
    return path + " v" + v.number + ": " + v.content();
  }

  public String restore(String user, String path, Long version, String versionText) {
    FileNode file = file(path);
    if (!acl.can(user, file, AccessControl.Access.WRITE)) return "refused: " + user + " cannot write " + path;
    Version v = at(file, version);
    if (v == null) return "refused: " + path + " has no version " + versionText;
    // Restoring never copies bytes: the new version points at the same chunks.
    return addVersion(file, file.parent != null ? file.parent : root, v.chunks, v.size, " = v" + versionText);
  }

  public String share(String user, String path, String other, String role) {
    Node node = node(path);
    if (!node.owner().equals(user)) return "refused: only " + node.owner() + " can share " + path;
    acl.grant(node, other, role);
    return other + " can " + role + " " + path;
  }

  public String delete(String user, String path) {
    Node node = node(path);
    if (!acl.can(user, node, AccessControl.Access.WRITE)) return "refused: " + user + " cannot write " + path;
    if (node instanceof Folder) {
      if (!((Folder) node).children.isEmpty()) return "refused: " + path + " is not empty";
      if (node.parent != null) node.parent.children.remove(node.name);
      return "deleted " + path;
    }
    FileNode file = (FileNode) node;
    long freed = 0;
    for (Version v : file.versions) freed += store.release(v.chunks);
    if (file.parent != null) file.parent.children.remove(file.name);
    int n = file.versions.size();
    return "deleted " + path + " (" + n + " version" + (n == 1 ? "" : "s") + ", freed " + freed + " bytes)";
  }

  public String ls(String user, String path) {
    Node node = node(path);
    if (!(node instanceof Folder)) throw new IllegalArgumentException(path + " is not a folder");
    if (!acl.can(user, node, AccessControl.Access.READ)) return "refused: " + user + " cannot read " + path;
    List<Node> items = new ArrayList<>(((Folder) node).children.values());
    items.sort((a, b) -> localeCompare(a.name, b.name));
    List<String> labels = new ArrayList<>();
    for (Node c : items) labels.add(c.label());
    return path + ": " + (labels.isEmpty() ? "empty" : String.join(", ", labels));
  }

  /** Close to JS localeCompare for plain names: case-insensitive first, then lower case before upper case. */
  static int localeCompare(String a, String b) {
    int d = a.toLowerCase().compareTo(b.toLowerCase());
    if (d != 0) return d;
    for (int i = 0; i < Math.min(a.length(), b.length()); i++) {
      char x = a.charAt(i), y = b.charAt(i);
      if (x != y) return Character.isLowerCase(x) ? -1 : 1;
    }
    return 0;
  }

  private static Version at(FileNode file, Long version) {
    if (version == null) return null;
    return file.version(version);
  }

  private String addVersion(FileNode file, Folder parent, List<String> chunks, long size, String note) {
    String owner = parent.owner();
    Long limit = quotas.get(owner);
    Node home = root.children.get(owner);
    long usage = (home == null ? 0 : home.size()) - file.size() + size;
    // Quota is charged to the folder's owner, whoever uploads.
    if (limit != null && usage > limit) return "refused: " + owner + "'s quota of " + limit + " bytes would be exceeded (" + usage + ")";
    long fresh = store.put(chunks);
    if (file.parent == null) parent.add(file);
    file.numbered += 1;
    file.versions.add(new Version(file.numbered, chunks, size));
    file.trim(KEEP_VERSIONS);
    return file.path() + " v" + file.numbered + note + " (" + size + " bytes, " + fresh + " new stored)";
  }

  private List<String> segments(String path) {
    if (!path.startsWith("/")) throw new IllegalArgumentException("Paths must start with /: " + path);
    List<String> parts = new ArrayList<>();
    for (String p : path.split("/", -1)) if (!p.isEmpty()) parts.add(p);
    if (parts.isEmpty()) throw new IllegalArgumentException("The root cannot be used directly");
    // Each user's top folder exists implicitly.
    String top = parts.get(0);
    if (!root.children.containsKey(top)) root.add(new Folder(top));
    return parts;
  }

  private Location locate(String path) {
    List<String> parts = segments(path);
    if (parts.size() < 2) throw new IllegalArgumentException("Already exists: " + path);
    Node parent = walk(parts.subList(0, parts.size() - 1));
    if (!(parent instanceof Folder)) throw new IllegalArgumentException("No folder " + parent.path());
    return new Location((Folder) parent, parts.get(parts.size() - 1));
  }

  private Node node(String path) {
    return walk(segments(path));
  }

  private FileNode file(String path) {
    Node n = node(path);
    if (!(n instanceof FileNode)) throw new IllegalArgumentException("No such file " + path);
    return (FileNode) n;
  }

  private Node walk(List<String> parts) {
    Node n = root;
    for (String p : parts) {
      Node next = n instanceof Folder ? ((Folder) n).children.get(p) : null;
      if (next == null) throw new IllegalArgumentException("No folder " + n.path() + "/" + p);
      n = next;
    }
    return n;
  }
}
