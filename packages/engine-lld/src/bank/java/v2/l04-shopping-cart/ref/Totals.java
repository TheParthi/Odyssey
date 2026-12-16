public class Totals {
  private final long subtotal;
  private final long discount;
  private final long total;

  Totals(long subtotal, long discount, long total) {
    this.subtotal = subtotal;
    this.discount = discount;
    this.total = total;
  }

  public long subtotal() { return subtotal; }
  public long discount() { return discount; }
  public long total() { return total; }
}
