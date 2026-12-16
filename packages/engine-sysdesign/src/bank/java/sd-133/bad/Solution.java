// Planted bug: a hop with no id is reported as mismatched instead of missing.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-133 Correlation-id audit: every downstream hop must carry the entry hop's id; report hops that lost it or minted a new one. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Map<String, Object>> hops = new ArrayList<>();
    for (Object raw : Json.list(in.get("hops"))) hops.add(Json.map(raw));
    Map<String, Object> root = null;
    int roots = 0;
    for (Map<String, Object> h : hops) {
      if (h.get("from") == null) {
        roots++;
        if (root == null) root = h;
      }
    }
    if (roots != 1) throw new IllegalArgumentException("Exactly one entry hop (from = null) is needed; found " + roots);
    Object rootIdRaw = root.get("id");
    if (rootIdRaw == null || "".equals(rootIdRaw)) throw new IllegalArgumentException("The entry hop must carry a correlation id");
    String rootId = Json.str(rootIdRaw);
    List<Object> missing = new ArrayList<>();
    List<Object> mismatched = new ArrayList<>();
    for (int i = 0; i < hops.size(); i++) {
      Map<String, Object> h = hops.get(i);
      String service = Json.str(h.get("service"));
      if (h.get("from") == null) continue;
      double from = Json.num(h.get("from"));
      if (from < 0 || from >= i) throw new IllegalArgumentException(service + ": caller index must point to an earlier hop");
      Object id = h.get("id");
      if (!rootId.equals(id)) mismatched.add(service);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("rootId", rootId);
    out.put("missing", missing);
    out.put("mismatched", mismatched);
    out.put("ok", missing.isEmpty() && mismatched.isEmpty());
    return out;
  }
}
