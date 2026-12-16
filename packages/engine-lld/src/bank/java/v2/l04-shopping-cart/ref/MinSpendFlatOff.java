public class MinSpendFlatOff implements Coupon {
  private final long off;
  private final long minSpend;

  MinSpendFlatOff(long off, long minSpend) {
    this.off = off;
    this.minSpend = minSpend;
  }

  public long discount(long subtotal) {
    return subtotal >= minSpend ? off : 0;
  }
}
