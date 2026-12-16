public class Subscription {
  /** A subscription's life. Prints the way the output names it. */
  enum Status {
    TRIALING("trialing"), ACTIVE("active"), PAST_DUE("past_due"), SUSPENDED("suspended"), CANCELLED("cancelled");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  static final long PERIOD = 30;

  Plan pendingPlan = null;
  boolean cancelAtEnd = false;
  long failures = 0;
  long nextRetry = 0;
  long due = 0;
  final String id;
  final String customer;
  Plan plan;
  final Coupon coupon;
  Status status;
  /** The next renewal day. While past due it stays on the missed renewal so the cycle does not drift. */
  long periodEnd;
  long couponLeft;

  Subscription(String id, String customer, Plan plan, long start, long trialDays, Coupon coupon) {
    this.id = id;
    this.customer = customer;
    this.plan = plan;
    this.coupon = coupon;
    this.status = trialDays > 0 ? Status.TRIALING : Status.ACTIVE;
    this.periodEnd = start + (trialDays > 0 ? trialDays : PERIOD);
    this.couponLeft = coupon == null ? 0 : coupon.cycles;
  }

  /** Plans can change while active and, since v2, during a trial. */
  boolean canUpgrade() {
    return status == Status.ACTIVE || status == Status.TRIALING;
  }

  /** What the next period costs, with the coupon if it still has cycles left. */
  public long price() {
    return coupon != null && couponLeft > 0 ? coupon.apply(plan.price) : plan.price;
  }

  public String couponNote() {
    return coupon != null && couponLeft > 0 ? " (" + coupon.code + " " + coupon.percent + "%)" : "";
  }
}
