public class CartLine {
  private final Product product;
  private long qty;

  CartLine(Product product, long qty) {
    this.product = product;
    this.qty = qty;
  }

  public Product product() { return product; }
  public long qty() { return qty; }
  void addQty(long more) { qty += more; }

  public long amount() {
    return product.price() * qty;
  }
}
