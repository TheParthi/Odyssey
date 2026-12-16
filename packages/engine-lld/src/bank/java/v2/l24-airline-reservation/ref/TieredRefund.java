public class TieredRefund implements RefundPolicy {
  public long percent(long daysBefore) {
    if (daysBefore >= 7) return 100;
    return daysBefore >= 1 ? 50 : 0;
  }
}
