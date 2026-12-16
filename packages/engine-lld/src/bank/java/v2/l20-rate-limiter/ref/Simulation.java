import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    RateLimiter rl = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "config": {
          LimiterFactory factory = new LimiterFactory(o.str("algorithm"), o.dbl("limit"), o.dbl("windowMs"));
          rl = new RateLimiter(factory);
          out.add(factory.describe());
          break;
        }
        case "plan":
          if (rl == null) throw new IllegalArgumentException("Configure the limiter first");
          out.add(rl.plan(o.str("client"), o.dbl("limit")));
          break;
        case "request":
          if (rl == null) throw new IllegalArgumentException("Configure the limiter first");
          out.add(rl.request(o.str("client"), o.num("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
