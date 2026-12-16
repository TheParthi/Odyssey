import java.util.HashMap;
import java.util.Map;

public class Inventory {
  private final Map<String, StockItem> items = new HashMap<>();

  public StockItem add(String sku, long qty, long price) {
    if (items.containsKey(sku)) throw new IllegalArgumentException("Duplicate SKU " + sku);
    StockItem it = new StockItem(sku, qty, price);
    items.put(sku, it);
    return it;
  }

  public StockItem get(String sku) {
    StockItem it = items.get(sku);
    if (it == null) throw new IllegalArgumentException("Unknown SKU " + sku);
    return it;
  }
}
