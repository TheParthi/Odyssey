import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    VendingMachine m = new VendingMachine();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "stock":
          m.inventory().stock(o.str("code"), o.str("name"), o.num("price"), o.num("qty"));
          out.add("stocked " + o.str("code"));
          break;
        case "insert":
          out.add(m.insert(o.num("coin")));
          break;
        case "select":
          out.add(m.select(o.str("code")));
          break;
        case "cancel":
          out.add(m.cancel());
          break;
        case "maintenance":
          out.add(m.setMaintenance(o.bool("on")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
