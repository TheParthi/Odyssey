import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    List<IngredientListener> listeners = new ArrayList<>();
    listeners.add(new LowIngredientAlert());
    CoffeeMachine m = new CoffeeMachine(new Menu(), listeners);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "refill":
          out.add(m.refill(o.str("ingredient"), o.num("units"), o.isWhole("units")));
          break;
        case "order":
          out.add(m.order(o.str("drink"), o.strings("addons"), o.num("paid"), o.isWhole("paid")));
          break;
        case "stock":
          out.add(m.stock());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
