// Planted bug: a removed field is reported as an error even when its number was reserved.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-032 Protobuf schema evolution: removed numbers must be reserved, types must not change, renames warn. */
public final class Solution {
  static final class Msg {
    final double number;
    final String text;

    Msg(double number, String text) {
      this.number = number;
      this.text = text;
    }
  }

  static List<Object> order(List<Msg> xs) {
    xs.sort((a, b) -> Double.compare(a.number, b.number));
    List<Object> out = new ArrayList<>();
    for (Msg m : xs) out.add(m.text);
    return out;
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    List<Object> old = Json.list(in.get("old"));
    List<Object> next = Json.list(in.get("next"));
    for (List<Object> schema : List.of(old, next)) {
      Set<Double> nums = new HashSet<>();
      for (Object f : schema) nums.add(Json.num(Json.map(f).get("number")));
      if (nums.size() != schema.size()) throw new IllegalArgumentException("Field numbers must be unique within a schema");
    }
    Map<Double, Map<String, Object>> byNum = new HashMap<>();
    for (Object f : next) byNum.put(Json.num(Json.map(f).get("number")), Json.map(f));
    Set<Double> reserved = new HashSet<>();
    for (Object r : Json.list(in.get("reserved"))) reserved.add(Json.num(r));
    List<Msg> errors = new ArrayList<>();
    List<Msg> warnings = new ArrayList<>();
    for (Object f : old) {
      Map<String, Object> o = Json.map(f);
      double num = Json.num(o.get("number"));
      String label = Json.write(o.get("number"));
      Map<String, Object> n = byNum.get(num);
      if (n == null) {
        errors.add(new Msg(num, "field " + label + " (" + Json.str(o.get("name")) + ") removed without reserving its number"));
      } else {
        if (!Json.str(n.get("type")).equals(Json.str(o.get("type")))) errors.add(new Msg(num, "field " + label + " type changed " + Json.str(o.get("type")) + " → " + Json.str(n.get("type"))));
        if (!Json.str(n.get("name")).equals(Json.str(o.get("name")))) warnings.add(new Msg(num, "field " + label + " renamed " + Json.str(o.get("name")) + " → " + Json.str(n.get("name")) + " (breaks JSON clients)"));
      }
    }
    for (Object f : next) {
      Map<String, Object> n = Json.map(f);
      double num = Json.num(n.get("number"));
      if (reserved.contains(num)) errors.add(new Msg(num, "field " + Json.write(n.get("number")) + " (" + Json.str(n.get("name")) + ") uses a reserved number"));
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("compatible", errors.isEmpty());
    out.put("errors", order(errors));
    out.put("warnings", order(warnings));
    return out;
  }
}
