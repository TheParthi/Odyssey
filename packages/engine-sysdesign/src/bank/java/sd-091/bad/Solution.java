// Planted bug: an insert exactly at the cursor always moves it right, ignoring the bias.
import java.util.LinkedHashMap;
import java.util.Map;

/** sd-091 Transform a cursor through edits: inserts before it push it right, deletes before it pull it left. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    String text = Json.str(in.get("text"));
    double cursor = Json.num(in.get("cursor"));
    String bias = Json.str(in.get("bias"));
    if (cursor < 0 || cursor > text.length()) throw new IllegalArgumentException("Cursor is outside the document");
    for (Object raw : Json.list(in.get("ops"))) {
      Map<String, Object> op = Json.map(raw);
      boolean delete = Json.str(op.get("type")).equals("delete");
      double pos = Json.num(op.get("pos"));
      double len = delete ? Json.num(op.get("len")) : 0;
      double end = pos + len;
      if (pos < 0 || end > text.length() || (delete && len < 0)) throw new IllegalArgumentException("Operation at " + js(pos) + " is outside the document");
      int p = (int) pos;
      if (!delete) {
        String ins = Json.str(op.get("text"));
        if (pos < cursor || (pos == cursor)) cursor += ins.length();
        text = text.substring(0, p) + ins + text.substring(p);
      } else {
        if (cursor >= end) cursor -= len;
        else if (cursor > pos) cursor = pos;
        text = text.substring(0, p) + text.substring((int) end);
      }
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("text", text);
    out.put("cursor", cursor);
    return out;
  }

  private static String js(double d) {
    return d == Math.rint(d) && Math.abs(d) < 1e15 ? Long.toString((long) d) : Double.toString(d);
  }
}
