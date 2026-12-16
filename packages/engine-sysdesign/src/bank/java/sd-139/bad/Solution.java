// Planted bug: a field present with a null value is counted as missing.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;

/** sd-139 Log schema drift: compare records against a baseline schema for added fields, missing fields and type changes. */
public final class Solution {
  private static final List<String> TYPES = Arrays.asList("string", "number", "boolean", "object", "array", "null");

  private static String typeOf(Object v) {
    if (v == null) return "null";
    if (v instanceof List) return "array";
    if (v instanceof String) return "string";
    if (v instanceof Number) return "number";
    if (v instanceof Boolean) return "boolean";
    return "object";
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Map<String, Object> baseline = Json.map(in.get("baseline"));
    for (Map.Entry<String, Object> e : baseline.entrySet())
      if (!TYPES.contains(e.getValue())) throw new IllegalArgumentException(e.getKey() + ": unknown type " + e.getValue());
    Set<String> added = new TreeSet<>();
    Map<String, Long> missingCount = new TreeMap<>();
    Map<String, Set<String>> seen = new HashMap<>();
    for (Object raw : Json.list(in.get("records"))) {
      Map<String, Object> r = Json.map(raw);
      for (String f : baseline.keySet()) if (r.get(f) == null) missingCount.put(f, missingCount.containsKey(f) ? missingCount.get(f) + 1 : 1L);
      for (Map.Entry<String, Object> e : r.entrySet()) {
        if (!baseline.containsKey(e.getKey())) {
          added.add(e.getKey());
          continue;
        }
        if (!seen.containsKey(e.getKey())) seen.put(e.getKey(), new TreeSet<String>());
        seen.get(e.getKey()).add(typeOf(e.getValue()));
      }
    }
    List<Object> missing = new ArrayList<>();
    for (Map.Entry<String, Long> e : missingCount.entrySet()) {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("field", e.getKey());
      row.put("records", e.getValue());
      missing.add(row);
    }
    List<String> changedFields = new ArrayList<>();
    for (Map.Entry<String, Object> e : baseline.entrySet()) {
      Set<String> types = seen.get(e.getKey());
      if (types == null) continue;
      for (String t : types) if (!t.equals(e.getValue())) {
        changedFields.add(e.getKey());
        break;
      }
    }
    Collections.sort(changedFields);
    List<Object> typeChanged = new ArrayList<>();
    for (String f : changedFields) {
      Map<String, Object> row = new LinkedHashMap<>();
      row.put("field", f);
      row.put("expected", baseline.get(f));
      row.put("seen", new ArrayList<Object>(seen.get(f)));
      typeChanged.add(row);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("added", new ArrayList<Object>(added));
    out.put("missing", missing);
    out.put("typeChanged", typeChanged);
    return out;
  }
}
