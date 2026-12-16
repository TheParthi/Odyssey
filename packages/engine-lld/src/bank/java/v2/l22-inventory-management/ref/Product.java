public class Product {
  final String sku;
  final String name;
  final long threshold;

  Product(String sku, String name, long threshold) {
    this.sku = sku;
    this.name = name;
    this.threshold = threshold;
  }

  boolean isLow(long available) {
    return available < threshold;
  }
}
