import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Simulation {
  private static Map<String, Long> holdings(Op o) {
    Map<String, Long> out = new LinkedHashMap<>();
    if (!o.has("holdings")) return out;
    Object raw = o.raw("holdings");
    if (!(raw instanceof Map)) throw new IllegalArgumentException("Field holdings is not an object");
    for (Map.Entry<?, ?> e : ((Map<?, ?>) raw).entrySet()) {
      Object v = e.getValue();
      if (!(v instanceof Long)) throw new IllegalArgumentException("Holding " + e.getKey() + " must be a whole number");
      out.put(String.valueOf(e.getKey()), (Long) v);
    }
    return out;
  }

  public static List<String> simulate(List<Op> script) {
    Brokerage b = new Brokerage();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "account":
          out.add(b.openAccount(o.str("name"), o.num("cash"), holdings(o)));
          break;
        case "limit":
          // A missing price is not a whole number, so place() refuses it in the same place as a bad one.
          out.add(b.place(o.str("user"), o.str("side"), o.str("symbol"), o.num("qty"), o.isWhole("qty"), o.has("price") ? o.num("price") : 0L, o.has("price") && o.isWhole("price")));
          break;
        case "market":
          out.add(b.place(o.str("user"), o.str("side"), o.str("symbol"), o.num("qty"), o.isWhole("qty"), null, true));
          break;
        case "cancel":
          out.add(b.cancel(o.str("user"), o.str("order")));
          break;
        case "book":
          out.add(b.bookOf(o.str("symbol")));
          break;
        case "portfolio":
          out.add(b.portfolio(o.str("user")));
          break;
        case "fee":
          out.add(b.setFee(o.num("amount"), o.isWhole("amount")));
          break;
        case "fees":
          out.add(b.fees());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
