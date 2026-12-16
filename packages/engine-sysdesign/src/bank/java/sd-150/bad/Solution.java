// Planted bug: switching clients to a credential is not checked against what the server accepts, so the outage goes unreported.
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/** sd-150 Zero-downtime credential rotation: create, accept, switch use, stop accepting the old one, then delete; flag outages. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String inUse = Json.str(in.get("current"));
    Set<String> exists = new HashSet<>();
    exists.add(inUse);
    TreeSet<String> accepted = new TreeSet<>();
    accepted.add(inUse);
    List<Object> log = new ArrayList<>();
    for (Object raw : Json.list(in.get("plan"))) {
      Map<String, Object> step = Json.map(raw);
      String op = Json.str(step.get("op"));
      String v = Json.str(step.get("v"));
      String out;
      if (op.equals("create")) {
        exists.add(v);
        out = "ok";
      } else if (!exists.contains(v)) out = "rejected: " + v + " does not exist";
      else if (op.equals("accept")) {
        accepted.add(v);
        out = "ok";
      } else if (op.equals("use")) {
        inUse = v;
        out = "ok";
      } else if (op.equals("unaccept")) {
        accepted.remove(v);
        out = v.equals(inUse) ? outage(v, accepted) : "ok";
      } else if (op.equals("delete")) {
        if (accepted.contains(v) || inUse.equals(v)) out = "rejected: " + v + " still in use";
        else {
          exists.remove(v);
          out = "ok";
        }
      } else throw new IllegalArgumentException("Unknown step " + op);
      log.add(out);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("log", log);
    out.put("accepted", new ArrayList<Object>(accepted));
    out.put("inUse", inUse);
    return out;
  }

  private static String outage(String v, Set<String> accepted) {
    return "OUTAGE: clients present " + v + ", server accepts [" + String.join(", ", accepted) + "]";
  }
}
