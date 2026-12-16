/** The next thing due: a subscription and the day. */
public class BillingEvent {
  final Subscription sub;
  final long day;

  BillingEvent(Subscription sub, long day) {
    this.sub = sub;
    this.day = day;
  }
}
