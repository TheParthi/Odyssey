public class PercentFee {
  private final long percent;

  PercentFee(long percent) {
    this.percent = percent;
  }

  long refund(long amount) {
    return amount * (100 - percent) / 100;
  }
}
