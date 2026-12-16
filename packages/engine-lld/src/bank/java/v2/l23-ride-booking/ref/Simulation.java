import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    RideService service = new RideService(new NearestDriver(), new DistanceFare());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "matching": {
          String rule = o.str("rule");
          if (!rule.equals("nearest") && !rule.equals("rated")) throw new IllegalArgumentException("Unknown matching rule " + rule);
          service.setMatcher(rule.equals("rated") ? new RatedWithinRadius() : new NearestDriver());
          out.add("matching: " + (rule.equals("rated") ? "highest rated within 3 km" : "nearest"));
          break;
        }
        case "driver":
          out.add(service.addDriver(o.str("id"), new Point(o.num("x"), o.num("y")), o.str("vehicle")));
          break;
        case "surge": {
          double percent = o.dbl("percent");
          if (percent != Math.floor(percent) || Double.isInfinite(percent) || percent < 100 || percent > 300) throw new IllegalArgumentException("Surge must be 100 to 300 percent");
          out.add("surge " + service.setSurge((long) percent) + "%");
          break;
        }
        case "request":
          out.add(service.request(o.str("rider"), new Point(o.num("x"), o.num("y")), new Point(o.num("toX"), o.num("toY")), o.str("vehicle")));
          break;
        case "start":
          out.add(service.start(o.str("trip")));
          break;
        case "complete":
          out.add(service.complete(o.str("trip")));
          break;
        case "cancel":
          out.add(service.cancel(o.str("trip"), o.str("by")));
          break;
        case "rate":
          out.add(service.rate(o.str("trip"), o.dbl("stars")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
