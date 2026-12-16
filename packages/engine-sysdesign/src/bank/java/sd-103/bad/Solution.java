// Planted bug: cancelling a reservation does not return its stock.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** sd-103 Idempotent reservation: each saga reserves once; cancel returns stock; confirm locks it; repeats are harmless. */
public final class Solution {
  private static final class Saga {
    String state;
    long qty;

    Saga(String state, long qty) {
      this.state = state;
      this.qty = qty;
    }
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }

  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object stockRaw = in.get("stock");
    if (!isWhole(stockRaw) || Json.num(stockRaw) < 0) throw new IllegalArgumentException("Stock must be a non-negative integer");
    long available = Json.lng(stockRaw);
    Map<String, Saga> sagas = new HashMap<>();
    List<Object> log = new ArrayList<>();
    for (Object raw : Json.list(in.get("commands"))) {
      Map<String, Object> c = Json.map(raw);
      String id = Json.str(c.get("saga"));
      String cmd = Json.str(c.get("cmd"));
      Saga s = sagas.get(id);
      String out;
      if (cmd.equals("reserve")) {
        Object qtyRaw = c.get("qty");
        if (!isWhole(qtyRaw) || Json.num(qtyRaw) < 1) throw new IllegalArgumentException("Quantity must be a positive integer");
        long qty = Json.lng(qtyRaw);
        if (s == null) {
          if (qty <= available) {
            available -= qty;
            sagas.put(id, new Saga("reserved", qty));
            out = "reserved";
          } else {
            sagas.put(id, new Saga("rejected", 0));
            out = "rejected: insufficient (" + available + " < " + qty + ")";
          }
        } else out = s.state.equals("cancelled") ? "ignored: cancelled" : "already " + s.state;
      } else if (cmd.equals("cancel")) {
        if (s == null) {
          sagas.put(id, new Saga("cancelled", 0));
          out = "cancelled (nothing reserved)";
        } else if (s.state.equals("reserved")) {
          s.state = "cancelled";
          out = "cancelled";
        } else if (s.state.equals("confirmed")) out = "refused: confirmed";
        else out = "already " + s.state;
      } else if (s != null && s.state.equals("reserved")) {
        s.state = "confirmed";
        out = "confirmed";
      } else out = s != null && s.state.equals("confirmed") ? "already confirmed" : "refused: " + (s == null ? "unknown" : s.state);
      log.add(out);
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("log", log);
    out.put("available", available);
    return out;
  }
}
