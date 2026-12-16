import java.util.ArrayList;
import java.util.List;

public class FileNode extends Node {
  final List<Version> versions = new ArrayList<>();

  FileNode(String name) {
    super(name);
  }

  public Version current() {
    return versions.isEmpty() ? null : versions.get(versions.size() - 1);
  }

  public long size() {
    Version v = current();
    return v == null ? 0 : v.size;
  }

  public String label() {
    return name + " (v" + versions.size() + ")";
  }
}
