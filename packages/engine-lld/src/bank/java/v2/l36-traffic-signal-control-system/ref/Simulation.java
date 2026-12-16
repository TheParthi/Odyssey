import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static Controller need(Controller c) {
    if (c == null) throw new IllegalArgumentException("Set up the junction first");
    return c;
  }

  public static List<String> simulate(List<Op> script) {
    Controller c = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "setup": {
          List<Op> specs = new ArrayList<>();
          for (Object x : o.list("phases")) specs.add(new Op(x));
          c = new Controller(specs, o.num("allRed"), o.isWhole("allRed"), o.has("walk") ? o.dbl("walk") : 0);
          long total = 0;
          List<String> parts = new ArrayList<>();
          for (Phase p : c.phases) {
            total += p.green + p.yellow + c.allRed;
            parts.add(p.name + " " + p.green + "+" + p.yellow);
          }
          total += c.walk;
          out.add("cycle: " + String.join(", ", parts) + ", all-red " + c.allRed + (c.walk > 0 ? ", walk " + c.walk : "") + " (" + total + " s)");
          break;
        }
        case "tick":
          out.add(need(c).tick(o.num("seconds"), o.isWhole("seconds")));
          break;
        case "status":
          out.add(need(c).status());
          break;
        case "emergency":
          out.add(need(c).emergency(o.str("phase")));
          break;
        case "clear":
          out.add(need(c).clear());
          break;
        case "flash":
          out.add(need(c).flash(o.bool("on")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
