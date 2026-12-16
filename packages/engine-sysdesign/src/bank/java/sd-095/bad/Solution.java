// Planted bug: a timeout while prepared aborts, as in two-phase commit.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-095 Three-phase commit participant: a timeout after preCommit commits, any earlier timeout aborts. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String vote = Json.str(in.get("vote"));
    String s = "init";
    List<Object> history = new ArrayList<>();
    history.add(s);
    for (Object raw : Json.list(in.get("messages"))) {
      String m = Json.str(raw);
      if (s.equals("committed") || s.equals("aborted")) continue;
      String next;
      if (m.equals("abort")) next = "aborted";
      else if (m.equals("timeout")) next = "aborted";
      else if (s.equals("init") && m.equals("canCommit")) next = vote.equals("yes") ? "waiting" : "aborted";
      else if (s.equals("waiting") && m.equals("preCommit")) next = "prepared";
      else if (s.equals("prepared") && m.equals("doCommit")) next = "committed";
      else throw new IllegalArgumentException("Unexpected " + m + " in state " + s);
      s = next;
      history.add(s);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("final", s);
    out.put("history", history);
    return out;
  }
}
