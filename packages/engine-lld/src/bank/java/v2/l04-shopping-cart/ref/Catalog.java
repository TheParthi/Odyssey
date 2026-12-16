import java.util.HashMap;
import java.util.Map;

public class Catalog {
  private final Map<String, Product> products = new HashMap<>();

  public void add(Product product) {
    products.put(product.sku(), product);
  }

  public Product get(String sku) {
    Product found = products.get(sku);
    if (found == null) throw new IllegalArgumentException("Unknown product " + sku);
    return found;
  }
}
