// Planted bug: a trial upgrade is stored as a pending plan change instead of switching now, so the trial-end invoice reads as a later plan move.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class BillingService {
  private final Map<String, Plan> plans = new HashMap<>();
  private final Map<String, Coupon> coupons = new HashMap<>();
  private final Map<String, Subscription> subs = new LinkedHashMap<>();
  private long clock = 0;
  private final CardsOnFile cards;
  private final ProrationPolicy proration;
  private final DunningPolicy dunning;

  BillingService(CardsOnFile cards, ProrationPolicy proration, DunningPolicy dunning) {
    this.cards = cards;
    this.proration = proration;
    this.dunning = dunning;
  }

  CardsOnFile cards() {
    return cards;
  }

  public String addPlan(Plan p, boolean whole) {
    if (!whole || p.price < 1) throw new IllegalArgumentException("Price must be a positive whole number");
    plans.put(p.id, p);
    return "plan " + p.id + ": " + p.price + " per " + Subscription.PERIOD + " days";
  }

  public String addCoupon(Coupon c, boolean whole) {
    if (!whole || c.percent < 1 || c.percent > 100) throw new IllegalArgumentException("Percent must be 1 to 100");
    coupons.put(c.code, c);
    return "coupon " + c.code + ": " + c.percent + "% off for " + c.cycles + " cycles";
  }

  public String subscribe(String id, String customer, String planId, long day, boolean wholeDay, long trialDays, String code) {
    at(day, wholeDay, false);
    if (subs.containsKey(id)) throw new IllegalArgumentException("Duplicate subscription " + id);
    Coupon coupon = null;
    if (code != null) {
      coupon = coupons.get(code);
      if (coupon == null) throw new IllegalArgumentException("Unknown coupon " + code);
    }
    Subscription s = new Subscription(id, customer, plan(planId), day, trialDays, coupon);
    if (s.status == Subscription.Status.TRIALING) {
      subs.put(id, s);
      return id + ": " + customer + " on " + planId + ", trial until day " + s.periodEnd;
    }
    long amount = s.price();
    String note = s.couponNote();
    if (!cards.charge(customer, amount)) return "refused: first payment of " + amount + " declined";
    s.couponLeft = Math.max(0, s.couponLeft - 1);
    subs.put(id, s);
    return id + ": " + customer + " on " + planId + ", invoice " + amount + " paid" + note + ", renews day " + s.periodEnd;
  }

  public String upgrade(String id, String planId, long day, boolean wholeDay) {
    at(day, wholeDay, false);
    Subscription s = sub(id);
    Plan next = plan(planId);
    if (!s.canUpgrade()) return "refused: " + id + " is " + s.status;
    if (!next.costsMoreThan(s.plan)) return "refused: " + planId + " is not an upgrade from " + s.plan.id + "; use downgrade";
    if (s.status == Subscription.Status.TRIALING) {
      // Nothing has been paid yet, so there is nothing to prorate.
      String was = s.plan.id;
      s.pendingPlan = next;
      return id + ": " + was + " → " + planId + " on day " + day + ", no charge during trial";
    }
    Proration p = proration.prorate(s.plan.price, next.price, s.periodEnd - day);
    long net = p.charge - p.credit;
    if (!cards.charge(s.customer, net)) return "refused: prorated charge of " + net + " declined";
    String from = s.plan.id;
    s.plan = next;
    return id + ": " + from + " → " + planId + " on day " + day + ", prorated charge " + net + " (" + p.charge + " − " + p.credit + " credit)";
  }

  public String downgrade(String id, String planId, long day, boolean wholeDay) {
    at(day, wholeDay, false);
    Subscription s = sub(id);
    Plan next = plan(planId);
    if (s.status != Subscription.Status.ACTIVE) return "refused: " + id + " is " + s.status;
    if (!s.plan.costsMoreThan(next)) return "refused: " + planId + " is not a downgrade from " + s.plan.id;
    // Downgrades wait for the renewal: the customer already paid for this period.
    s.pendingPlan = next;
    return id + ": moves to " + planId + " on day " + s.periodEnd;
  }

  public String cancel(String id, long day, boolean wholeDay) {
    at(day, wholeDay, false);
    Subscription s = sub(id);
    if (!s.canUpgrade()) return "refused: " + id + " is " + s.status;
    s.cancelAtEnd = true;
    return id + " cancels at day " + s.periodEnd;
  }

  public String reactivate(String id, long day, boolean wholeDay) {
    at(day, wholeDay, false);
    Subscription s = sub(id);
    if (s.status != Subscription.Status.SUSPENDED) return "refused: " + id + " is " + s.status;
    if (!cards.charge(s.customer, s.due)) return "refused: payment of " + s.due + " declined";
    s.status = Subscription.Status.ACTIVE;
    s.periodEnd = day + Subscription.PERIOD;
    return id + " reactivated on day " + day + ": paid " + s.due + ", renews day " + s.periodEnd;
  }

  public String advance(long day, boolean wholeDay) {
    at(day, wholeDay, true);
    List<String> out = new ArrayList<>();
    for (BillingEvent e = nextEvent(day); e != null; e = nextEvent(day)) out.add("day " + e.day + ": " + process(e.sub, e.day));
    return out.isEmpty() ? "nothing due" : String.join(" | ", out);
  }

  private BillingEvent nextEvent(long limit) {
    BillingEvent best = null;
    for (Subscription s : subs.values()) {
      Long d = s.status == Subscription.Status.PAST_DUE ? Long.valueOf(s.nextRetry) : s.status == Subscription.Status.ACTIVE || s.status == Subscription.Status.TRIALING ? Long.valueOf(s.periodEnd) : null;
      if (d != null && d <= limit && (best == null || d < best.day)) best = new BillingEvent(s, d);
    }
    return best;
  }

  private String process(Subscription s, long day) {
    if (s.status == Subscription.Status.PAST_DUE) {
      s.failures += 1;
      if (cards.charge(s.customer, s.due)) {
        s.status = Subscription.Status.ACTIVE;
        s.periodEnd += Subscription.PERIOD;
        return s.id + " retry " + s.failures + " paid; renews day " + s.periodEnd;
      }
      if (dunning.exhausted(s.failures)) {
        s.status = Subscription.Status.SUSPENDED;
        return s.id + " retry " + s.failures + " failed; suspended";
      }
      s.nextRetry = dunning.nextRetry(day);
      return s.id + " retry " + s.failures + " failed; retry day " + s.nextRetry;
    }
    if (s.cancelAtEnd) {
      s.status = Subscription.Status.CANCELLED;
      return s.id + " cancelled";
    }
    String head = "";
    if (s.pendingPlan != null) {
      s.plan = s.pendingPlan;
      s.pendingPlan = null;
      head = "now " + s.plan.id + "; ";
    }
    String what = s.status == Subscription.Status.TRIALING ? "trial ended; invoice" : "renewal";
    long amount = s.price();
    String note = s.couponNote();
    if (cards.charge(s.customer, amount)) {
      s.status = Subscription.Status.ACTIVE;
      s.couponLeft = Math.max(0, s.couponLeft - 1);
      s.periodEnd += Subscription.PERIOD;
      return s.id + " " + head + what + " " + amount + " paid" + note;
    }
    s.status = Subscription.Status.PAST_DUE;
    s.failures = 0;
    s.due = amount;
    s.nextRetry = dunning.nextRetry(day);
    return s.id + " " + head + what + " " + amount + " failed; retry day " + s.nextRetry;
  }

  /** Every dated operation moves the clock forward; renewals due before it must have been processed. */
  private void at(long day, boolean whole, boolean advancing) {
    if (!whole || day < clock) throw new IllegalArgumentException("Days must not go backwards");
    if (!advancing && nextEvent(day - 1) != null) throw new IllegalArgumentException("Advance first: billing events are due before day " + day);
    clock = day;
  }

  private Plan plan(String id) {
    Plan p = plans.get(id);
    if (p == null) throw new IllegalArgumentException("Unknown plan " + id);
    return p;
  }

  private Subscription sub(String id) {
    Subscription s = subs.get(id);
    if (s == null) throw new IllegalArgumentException("Unknown subscription " + id);
    return s;
  }
}
