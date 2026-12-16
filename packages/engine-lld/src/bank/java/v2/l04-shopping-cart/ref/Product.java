public class Product {
  private final String sku;
  private final String name;
  private final long price;
  private long stock;

  Product(String sku, String name, long price, long stock) {
    this.sku = sku;
    this.name = name;
    this.price = price;
    this.stock = stock;
  }

  public String sku() { return sku; }
  public String name() { return name; }
  public long price() { return price; }
  public long stock() { return stock; }
  void removeStock(long qty) { stock -= qty; }
}
