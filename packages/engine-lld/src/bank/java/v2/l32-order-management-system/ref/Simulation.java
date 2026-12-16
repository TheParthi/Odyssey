import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    OrderService svc = new OrderService(new WindowReturn(7), new WindowReturn(30));
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "stock": {
          StockItem it = svc.inventory().add(o.str("sku"), o.num("qty"), o.num("price"));
          out.add(it.sku + ": " + it.onHand() + " in stock at " + it.price);
          break;
        }
        case "place":
          out.add(svc.place(o.str("order"), lines(o), o.has("premium") && o.bool("premium")));
          break;
        case "ship":
          out.add(svc.ship(o.str("order"), lines(o)));
          break;
        case "deliver":
          out.add(svc.deliver(o.str("shipment"), o.num("day")));
          break;
        case "cancel":
          out.add(svc.cancel(o.str("order"), o.has("sku") ? o.str("sku") : null));
          break;
        case "return":
          out.add(svc.returnItems(o.str("order"), o.str("sku"), o.num("qty"), o.isWhole("qty"), o.num("day")));
          break;
        case "status":
          out.add(svc.status(o.str("order")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }

  /** The lines field: a list of [sku, qty] pairs. */
  private static List<SkuQty> lines(Op o) {
    List<SkuQty> out = new ArrayList<>();
    for (Object x : o.list("lines")) {
      if (!(x instanceof List) || ((List<?>) x).size() < 2) throw new IllegalArgumentException("Each line must be [sku, qty]");
      List<?> pair = (List<?>) x;
      Object q = pair.get(1);
      if (q instanceof Long) out.add(new SkuQty(String.valueOf(pair.get(0)), (Long) q, true));
      else if (q instanceof Double) out.add(new SkuQty(String.valueOf(pair.get(0)), (long) (double) (Double) q, false));
      else throw new IllegalArgumentException("Quantity must be a positive whole number");
    }
    return out;
  }
}
