import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    BookingService service = new BookingService(new TierPricing());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "show":
          service.addShow(new Show(o.str("id"), o.num("rows"), o.num("cols"), o.num("premiumRows")));
          out.add("show " + o.str("id"));
          break;
        case "hold":
          out.add(service.hold(o.str("user"), o.str("show"), o.strings("seats"), o.num("at")));
          break;
        case "group":
          out.add(service.group(o.str("user"), o.str("show"), o.dbl("count"), o.num("at")));
          break;
        case "confirm":
          out.add(service.confirm(o.str("user"), o.str("hold"), o.num("at")));
          break;
        case "cancel":
          out.add(service.cancel(o.str("booking")));
          break;
        case "available":
          out.add(service.available(o.str("show"), o.num("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
