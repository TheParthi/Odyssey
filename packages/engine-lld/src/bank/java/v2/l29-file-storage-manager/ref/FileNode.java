import java.util.ArrayList;
import java.util.List;

public class FileNode extends Node {
  final List<Version> versions = new ArrayList<>();
  /** Version numbers keep counting after old versions are dropped. */
  long numbered = 0;

  FileNode(String name) {
    super(name);
  }

  public Version current() {
    return versions.isEmpty() ? null : versions.get(versions.size() - 1);
  }

  /** The version with this number, or null if it was never made or has been dropped. */
  public Version version(long number) {
    for (Version v : versions) if (v.number == number) return v;
    return null;
  }

  /** Drops the oldest versions beyond keep and returns them, so their chunks can be released. */
  List<Version> trim(int keep) {
    List<Version> dropped = new ArrayList<>();
    while (versions.size() > keep) dropped.add(versions.remove(0));
    return dropped;
  }

  public long size() {
    Version v = current();
    return v == null ? 0 : v.size;
  }

  public String label() {
    return name + " (v" + numbered + ")";
  }
}
