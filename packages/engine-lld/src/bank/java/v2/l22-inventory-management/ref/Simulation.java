import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Inventory inv = new Inventory();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "reorder":
          out.add(inv.reorder(o.str("sku"), o.dbl("qty")));
          break;
        case "add":
          out.add(inv.addProduct(o.str("sku"), o.str("name"), o.dbl("threshold")));
          break;
        case "strategy":
          out.add("allocation: " + inv.useStrategy(o.str("name").equals("single") ? new SingleWarehouse() : new MostStockFirst()));
          break;
        case "receive":
          out.add(inv.receive(o.str("warehouse"), o.str("sku"), o.dbl("qty")));
          break;
        case "reserve":
          out.add(inv.reserve(o.str("order"), o.str("sku"), o.dbl("qty")));
          break;
        case "release":
          out.add(inv.release(o.str("order")));
          break;
        case "ship":
          out.add(inv.ship(o.str("order")));
          break;
        case "transfer":
          out.add(inv.transfer(o.str("from"), o.str("to"), o.str("sku"), o.dbl("qty")));
          break;
        case "stock":
          out.add(inv.stock(o.str("sku")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
