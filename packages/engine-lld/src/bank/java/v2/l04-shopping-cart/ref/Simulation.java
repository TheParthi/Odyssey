import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Catalog catalog = new Catalog();
    Cart cart = new Cart(catalog);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "product":
          catalog.add(new Product(o.str("sku"), o.str("name"), o.num("price"), o.num("stock")));
          out.add("product " + o.str("sku"));
          break;
        case "add":
          out.add(cart.add(o.str("sku"), o.dbl("qty")));
          break;
        case "remove":
          out.add(cart.remove(o.str("sku")));
          break;
        case "coupon":
          out.add(cart.apply(o.str("code")));
          break;
        case "promotion":
          out.add(cart.promote(o.str("sku")));
          break;
        case "total": {
          Totals totals = cart.totals();
          out.add("subtotal " + totals.subtotal() + ", discount " + totals.discount() + ", total " + totals.total());
          break;
        }
        case "checkout":
          out.add(cart.checkout());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
