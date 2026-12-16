// Planted bug: a crashed coordinator is treated as an abort instead of leaving yes-voters blocked.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-093 Two-phase commit: commit only if everyone votes yes; a crashed coordinator leaves yes-voters blocked. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> votes = Json.list(in.get("votes"));
    if (votes.isEmpty()) throw new IllegalArgumentException("A transaction needs at least one participant");
    List<Object> yes = new ArrayList<>();
    for (Object raw : votes) {
      Map<String, Object> v = Json.map(raw);
      if ("yes".equals(v.get("vote"))) yes.add(v.get("participant"));
    }
    Map<String, Object> out = new LinkedHashMap<>();
    if (Json.bool(in.get("coordinatorCrashed"))) {
      out.put("decision", "abort");
      out.put("blocked", new ArrayList<Object>());
      return out;
    }
    out.put("decision", yes.size() == votes.size() ? "commit" : "abort");
    out.put("blocked", new ArrayList<Object>());
    return out;
  }
}
