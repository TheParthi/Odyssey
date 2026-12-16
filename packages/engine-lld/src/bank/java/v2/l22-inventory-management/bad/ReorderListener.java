// Planted bug: the reorder listener does not remember it already asked, so every change while stock is low sends another reorder.
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/** Observer: asks purchasing for a reorder once each time a product falls low. */
public class ReorderListener implements StockListener {
  private final Map<String, Long> quantities = new HashMap<>();
  private final Set<String> requested = new HashSet<>();

  void setReorder(String sku, long qty) {
    quantities.put(sku, qty);
  }

  public String onChange(Product product, long available) {
    Long qty = quantities.get(product.sku);
    if (qty == null) return null;
    if (!product.isLow(available)) {
      requested.remove(product.sku);
      return null;
    }
    requested.add(product.sku);
    return "purchasing: reorder " + qty + " " + product.name;
  }
}
