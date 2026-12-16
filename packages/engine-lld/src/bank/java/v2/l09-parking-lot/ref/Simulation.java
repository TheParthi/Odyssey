import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static ParkingLot need(ParkingLot lot) {
    if (lot == null) throw new IllegalArgumentException("Build the lot first");
    return lot;
  }

  public static List<String> simulate(List<Op> script) {
    ParkingLot lot = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "lot": {
          List<String> layouts = o.strings("levels");
          List<Level> levels = new ArrayList<>();
          for (int i = 0; i < layouts.size(); i++) levels.add(new Level(i + 1, layouts.get(i)));
          lot = new ParkingLot(levels);
          out.add("lot with " + layouts.size() + " level(s)");
          break;
        }
        case "strategy":
          need(lot).setStrategy(o.str("name").equals("best") ? new BestFit() : new FirstFit());
          out.add("strategy " + o.str("name"));
          break;
        case "park":
          out.add(need(lot).park(new Vehicle(o.str("plate"), o.str("size"), o.has("staff") && o.bool("staff"))));
          break;
        case "day": {
          boolean weekday = o.has("weekday") && o.bool("weekday");
          need(lot).rule().setWeekday(weekday);
          out.add(weekday ? "weekday: level 1 staff only" : "weekend: all levels open");
          break;
        }
        case "leave":
          out.add(need(lot).leave(o.str("plate")));
          break;
        case "board":
          out.add(need(lot).board());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
