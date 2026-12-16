import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Building building = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      if (!o.op.equals("building") && !o.op.equals("call") && !o.op.equals("go") && !o.op.equals("outage") && !o.op.equals("step") && !o.op.equals("fire")) {
        throw new IllegalArgumentException("Unknown operation " + o.op);
      }
      if (o.op.equals("building")) {
        building = new Building(o.num("floors"), o.num("cars"), new NearestCarDispatcher());
        out.add(js(o.dbl("floors")) + " floors, " + js(o.dbl("cars")) + " car(s)");
        continue;
      }
      if (building == null) throw new IllegalArgumentException("Create the building first");
      switch (o.op) {
        case "call":
          out.add(building.call(o.dbl("floor")));
          break;
        case "go":
          out.add(building.go(o.str("car"), o.dbl("floor")));
          break;
        case "outage":
          out.add(building.outage(o.str("car")));
          break;
        case "fire":
          out.add(building.setFire(o.has("on") && o.bool("on")));
          break;
        default:
          out.add(building.step(o.dbl("times")));
          break;
      }
    }
    return out;
  }

  /** A number the way JavaScript's String(x) prints it, for the values the scenarios use. */
  static String js(double d) {
    if (d == Math.rint(d) && Math.abs(d) < 1e15) return Long.toString((long) d);
    return Double.toString(d);
  }
}
