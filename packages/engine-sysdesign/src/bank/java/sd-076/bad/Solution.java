// Planted bug: a plain get returns the newest version that is not a delete marker, so a deleted key still reads.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** sd-076 Object versioning: every put and plain delete adds a version (a delete marker); a versioned delete removes one. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, List<String[]>> store = new HashMap<>(); // id, value (null = delete marker)
    long counter = 0;
    List<Object> results = new ArrayList<>();
    for (Object raw : Json.list(Json.map(input).get("ops"))) {
      Map<String, Object> o = Json.map(raw);
      String op = Json.str(o.get("op"));
      List<String[]> versions = store.computeIfAbsent(Json.str(o.get("key")), k -> new ArrayList<>());
      String version = o.get("version") == null ? null : Json.str(o.get("version"));
      String out;
      if (op.equals("put")) {
        counter++;
        versions.add(new String[] {"v" + counter, Json.str(o.get("value"))});
        out = "v" + counter;
      } else if (op.equals("list")) {
        StringBuilder b = new StringBuilder();
        for (int i = versions.size() - 1; i >= 0; i--) {
          if (b.length() > 0) b.append(',');
          String[] v = versions.get(i);
          b.append(v[1] == null ? v[0] + "(del)" : v[0]);
        }
        out = b.toString();
      } else if (op.equals("get")) {
        String[] v = null;
        if (version == null) { for (String[] x : versions) if (x[1] != null) v = x; }
        else for (String[] x : versions) if (x[0].equals(version)) { v = x; break; }
        if (v == null) out = version == null ? "NoSuchKey" : "NoSuchVersion";
        else if (v[1] == null) out = version == null ? "NoSuchKey" : "MethodNotAllowed";
        else out = v[1] + "@" + v[0];
      } else if (op.equals("delete")) {
        if (version == null) {
          counter++;
          versions.add(new String[] {"v" + counter, null});
          out = "v" + counter;
        } else {
          int idx = -1;
          for (int i = 0; i < versions.size(); i++) if (versions.get(i)[0].equals(version)) { idx = i; break; }
          if (idx < 0) out = "NoSuchVersion";
          else {
            versions.remove(idx);
            out = "removed " + version;
          }
        }
      } else {
        throw new IllegalArgumentException("Unknown operation " + op);
      }
      results.add(out);
    }
    return results;
  }
}
