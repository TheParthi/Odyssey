import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    ReservationSystem system = new ReservationSystem(new WindowFirst(), new TieredRefund());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "flight": {
          double fare = o.dbl("fare");
          if (fare != Math.floor(fare) || Double.isInfinite(fare) || fare < 1) throw new IllegalArgumentException("Fare must be a positive whole number");
          out.add(system.addFlight(new Flight(o.str("id"), o.str("route"), o.dbl("rows"), o.dbl("business"), o.dbl("width"), (long) fare)));
          break;
        }
        case "book":
          out.add(system.book(o.str("passenger"), o.str("flight"), o.has("seat") ? o.str("seat") : null, o.has("cabin") ? o.str("cabin") : null, o.has("tier") ? o.str("tier") : null));
          break;
        case "change":
          out.add(system.change(o.str("booking"), o.str("seat")));
          break;
        case "cancel":
          out.add(system.cancel(o.str("booking"), o.dbl("daysBefore")));
          break;
        case "manifest":
          out.add(system.manifest(o.str("flight")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
