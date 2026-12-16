// Planted bug: a side with a prepared participant still aborts, as if it were only waiting.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-096 Three-phase commit under a partition: each side runs the termination rule alone and the sides can disagree. */
public final class Solution {
  private static final List<String> KNOWN = Arrays.asList("waiting", "prepared", "committed", "aborted");

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> sides = Json.list(in.get("sides"));
    if (sides.isEmpty()) throw new IllegalArgumentException("At least one side is needed");
    List<Object> decisions = new ArrayList<>();
    for (int i = 0; i < sides.size(); i++) {
      List<Object> side = Json.list(sides.get(i));
      if (side.isEmpty()) throw new IllegalArgumentException("Side " + i + " has no participants");
      for (Object s : side) if (!KNOWN.contains(s)) throw new IllegalArgumentException("Unknown state " + s);
      if (side.contains("committed") && side.contains("aborted")) throw new IllegalArgumentException("Side " + i + " already holds both outcomes");
      String d = side.contains("committed") ? "commit" : side.contains("aborted") ? "abort" : "abort";
      decisions.add(d);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("decisions", decisions);
    out.put("split", new HashSet<>(decisions).size() > 1);
    return out;
  }
}
