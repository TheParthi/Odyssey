/** One [sku, qty] pair from a script; whole is false when qty is not a whole number. */
public class SkuQty {
  final String sku;
  final long qty;
  final boolean whole;

  SkuQty(String sku, long qty, boolean whole) {
    this.sku = sku;
    this.qty = qty;
    this.whole = whole;
  }
}
