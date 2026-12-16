public class DailyProration implements ProrationPolicy {
  public Proration prorate(long oldPrice, long newPrice, long daysLeft) {
    return new Proration(Math.round((double) (newPrice * daysLeft) / Subscription.PERIOD), Math.round((double) (oldPrice * daysLeft) / Subscription.PERIOD));
  }
}
