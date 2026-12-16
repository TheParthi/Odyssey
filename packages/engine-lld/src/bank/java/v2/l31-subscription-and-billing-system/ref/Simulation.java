import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    BillingService svc = new BillingService(new CardsOnFile(), new DailyProration(), new FixedRetries(3, 2));
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "plan":
          out.add(svc.addPlan(new Plan(o.str("id"), o.num("price")), o.isWhole("price")));
          break;
        case "coupon":
          out.add(svc.addCoupon(new Coupon(o.str("code"), o.num("percent"), o.num("cycles")), o.isWhole("percent")));
          break;
        case "card": {
          boolean works = o.bool("works");
          svc.cards().set(o.str("customer"), works);
          out.add(o.str("customer") + " card " + (works ? "works" : "declines"));
          break;
        }
        case "subscribe":
          out.add(svc.subscribe(o.str("sub"), o.str("customer"), o.str("plan"), o.num("day"), o.isWhole("day"), o.num("trialDays"), o.has("coupon") ? o.str("coupon") : null));
          break;
        case "upgrade":
          out.add(svc.upgrade(o.str("sub"), o.str("plan"), o.num("day"), o.isWhole("day")));
          break;
        case "downgrade":
          out.add(svc.downgrade(o.str("sub"), o.str("plan"), o.num("day"), o.isWhole("day")));
          break;
        case "cancel":
          out.add(svc.cancel(o.str("sub"), o.num("day"), o.isWhole("day")));
          break;
        case "reactivate":
          out.add(svc.reactivate(o.str("sub"), o.num("day"), o.isWhole("day")));
          break;
        case "advance":
          out.add(svc.advance(o.num("day"), o.isWhole("day")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
