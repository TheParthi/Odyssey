import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    RentalService svc = new RentalService();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "car":
          out.add(svc.addCar(o.str("plate"), o.str("type")));
          break;
        case "reserve":
          out.add(svc.reserve(o.str("customer"), o.str("type"), o.dbl("from"), o.dbl("to"), o.strings("addons")));
          break;
        case "pickup":
          out.add(svc.pickup(o.str("res")));
          break;
        case "return":
          out.add(svc.giveBack(o.str("res"), o.num("day")));
          break;
        case "maintenance":
          out.add(svc.maintenance(o.str("plate")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
