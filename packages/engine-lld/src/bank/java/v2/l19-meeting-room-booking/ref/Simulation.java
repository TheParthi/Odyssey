import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Scheduler s = new Scheduler();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "room":
          out.add(s.addRoom(o.str("name"), o.dbl("capacity"), o.strings("equipment"), o.has("floor") ? o.dbl("floor") : 0));
          break;
        case "book":
          out.add(s.book(o.str("organizer"), o.strings("attendees"), o.dbl("start"), o.dbl("end"), o.strings("needs"), o.has("floor") ? Long.valueOf(o.num("floor")) : null));
          break;
        case "cancel":
          out.add(s.cancel(o.str("meeting"), o.str("by")));
          break;
        case "schedule":
          out.add(s.schedule(o.str("room")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
