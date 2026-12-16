// Planted bug: rejected rows are reported 1-based instead of by their 0-based index.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-118 Small ETL: trim, validate amounts as plain decimals, convert to cents, de-duplicate ids (first or last wins), load sorted. */
public final class Solution {
  /** digits, optionally followed by a dot and one or two digits */
  private static boolean plainDecimal(String s) {
    int i = 0;
    while (i < s.length() && s.charAt(i) >= '0' && s.charAt(i) <= '9') i++;
    if (i == 0) return false;
    if (i == s.length()) return true;
    if (s.charAt(i) != '.') return false;
    int frac = s.length() - i - 1;
    if (frac < 1 || frac > 2) return false;
    for (int j = i + 1; j < s.length(); j++) if (s.charAt(j) < '0' || s.charAt(j) > '9') return false;
    return true;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object keepRaw = in.get("keep");
    if (!"first".equals(keepRaw) && !"last".equals(keepRaw)) throw new IllegalArgumentException("keep must be \"first\" or \"last\"");
    boolean keepLast = "last".equals(keepRaw);
    List<Object> rejected = new ArrayList<>();
    Map<String, Map<String, Object>> byId = new LinkedHashMap<>();
    List<Object> rows = Json.list(in.get("rows"));
    for (int i = 0; i < rows.size(); i++) {
      Map<String, Object> r = Json.map(rows.get(i));
      String id = Json.str(r.get("id")).trim();
      String reason = null;
      String amount = Json.str(r.get("amount")).trim();
      if (id.isEmpty()) reason = "missing id";
      else if (!plainDecimal(amount)) reason = "bad amount";
      if (reason != null) {
        Map<String, Object> rej = new LinkedHashMap<>();
        rej.put("row", (long) i + 1);
        rej.put("reason", reason);
        rejected.add(rej);
        continue;
      }
      Map<String, Object> clean = new LinkedHashMap<>();
      clean.put("id", id);
      clean.put("name", Json.str(r.get("name")).trim());
      clean.put("cents", Math.round(Double.parseDouble(amount) * 100));
      if (keepLast || !byId.containsKey(id)) byId.put(id, clean);
    }
    List<Map<String, Object>> loaded = new ArrayList<>(byId.values());
    loaded.sort((a, b) -> ((String) a.get("id")).compareTo((String) b.get("id")));
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("loaded", new ArrayList<Object>(loaded));
    out.put("rejected", rejected);
    return out;
  }
}
