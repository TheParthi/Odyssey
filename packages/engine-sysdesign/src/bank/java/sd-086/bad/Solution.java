// Planted bug: joint consensus only checks the new configuration's majority.
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-086 Joint consensus: during a membership change a decision needs a majority of the old AND the new configuration. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> old = Json.list(in.get("old"));
    List<Object> votes = Json.list(in.get("votes"));
    if (old.isEmpty()) throw new IllegalArgumentException("The old configuration needs at least one server");
    if (new HashSet<>(votes).size() != votes.size()) throw new IllegalArgumentException("Each server votes at most once");
    int oldVotes = count(old, votes);
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("oldVotes", (long) oldVotes);
    if (in.get("next") == null) {
      out.put("newVotes", null);
      out.put("quorum", majority(old, votes));
      return out;
    }
    List<Object> next = Json.list(in.get("next"));
    out.put("newVotes", (long) count(next, votes));
    out.put("quorum", majority(next, votes));
    return out;
  }

  private static int count(List<Object> cfg, List<Object> votes) {
    int n = 0;
    for (Object v : votes) if (cfg.contains(v)) n++;
    return n;
  }

  private static boolean majority(List<Object> cfg, List<Object> votes) {
    return count(cfg, votes) > cfg.size() / 2.0;
  }
}
