// Planted bug: a missing column is skipped instead of ending the usable prefix.
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-059 Composite index prefix: equality columns extend the usable prefix; a gap or a range ends it. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> cols = Json.list(in.get("indexColumns"));
    Map<String, Object> predicates = Json.map(in.get("predicates"));
    if (new HashSet<>(cols).size() != cols.size()) throw new IllegalArgumentException("An index cannot list a column twice");
    List<Object> usable = new ArrayList<>();
    for (Object c : cols) {
      String col = Json.str(c);
      Object p = predicates.get(col);
      if (p == null) continue;
      usable.add(col);
      if (Json.str(p).equals("range")) break;
    }
    Set<Object> used = new HashSet<>(usable);
    List<String> after = new ArrayList<>();
    for (String c : predicates.keySet()) if (!used.contains(c)) after.add(c);
    Collections.sort(after);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("usable", usable);
    out.put("filteredAfter", new ArrayList<Object>(after));
    out.put("indexUseful", !usable.isEmpty());
    return out;
  }
}
