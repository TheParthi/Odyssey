import java.util.LinkedHashSet;
import java.util.Set;

public class LowStockAlert implements StockListener {
  private final Set<String> alerted = new LinkedHashSet<>();

  public String onChange(Product product, long available) {
    boolean low = product.isLow(available);
    if (low && !alerted.contains(product.sku)) {
      alerted.add(product.sku);
      return "alert: " + product.name + " low (" + available + " < " + product.threshold + ")";
    }
    if (!low && alerted.remove(product.sku)) return product.name + " restocked (" + available + ")";
    return null;
  }
}
