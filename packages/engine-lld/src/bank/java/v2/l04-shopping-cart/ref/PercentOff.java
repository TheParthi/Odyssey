public class PercentOff implements Coupon {
  private final long percent;

  PercentOff(long percent) {
    this.percent = percent;
  }

  public long discount(long subtotal) {
    return Math.floorDiv(subtotal * percent, 100);
  }
}
