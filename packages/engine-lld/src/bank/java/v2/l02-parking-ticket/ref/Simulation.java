import java.util.ArrayList;
import java.util.List;

public class Simulation {
  private static TicketOffice need(TicketOffice office) {
    if (office == null) throw new IllegalArgumentException("The car park is not open yet");
    return office;
  }

  public static List<String> simulate(List<Op> script) {
    TicketOffice office = null;
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "open":
          office = new TicketOffice(new SpaceCounter(o.num("car"), o.num("bike"), o.num("truck")), new EvFirstHourFree(new HourlyFee()));
          out.add("open");
          break;
        case "enter":
          out.add(need(office).enter(o.str("plate"), o.str("type"), o.num("at"), o.has("ev") && o.bool("ev")));
          break;
        case "exit":
          out.add(need(office).exit(o.str("ticket"), o.num("at")));
          break;
        case "lost":
          out.add(need(office).lost(o.str("plate")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
