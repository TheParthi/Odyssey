import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    BookingService svc = new BookingService(new DemandPricing(new EarlyBirdPricing()), new PercentFee(10));
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "event": {
          List<Op> specs = new ArrayList<>();
          for (Object x : o.list("types")) specs.add(new Op(x));
          out.add(svc.addEvent(new EventListing(o.str("id"), specs)));
          break;
        }
        case "hold":
          out.add(svc.hold(o.str("hold"), o.str("customer"), o.str("event"), o.str("type"), o.num("qty"), o.isWhole("qty"), o.num("at"), o.isWhole("at")));
          break;
        case "pay":
          out.add(svc.pay(o.str("hold"), o.num("at"), o.isWhole("at")));
          break;
        case "refund":
          out.add(svc.refund(o.str("hold"), o.num("at"), o.isWhole("at")));
          break;
        case "tick":
          out.add(svc.tick(o.num("at"), o.isWhole("at")));
          break;
        case "cancelEvent":
          out.add(svc.cancelEvent(o.str("event"), o.num("at"), o.isWhole("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
