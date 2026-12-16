public class Coupon {
  final String code;
  final long percent;
  final long cycles;

  Coupon(String code, long percent, long cycles) {
    this.code = code;
    this.percent = percent;
    this.cycles = cycles;
  }

  public long apply(long amount) {
    return Math.round((double) (amount * (100 - percent)) / 100);
  }
}
