import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Hotel hotel = new Hotel(new RateCard(), new TwoDayPolicy());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "weekend": {
          List<String> days = new ArrayList<>();
          for (long d : o.nums("days")) {
            hotel.rates().addWeekend(d);
            days.add(String.valueOf(d));
          }
          out.add("weekend nights " + String.join(", ", days));
          break;
        }
        case "room":
          out.add(hotel.addRoom(o.str("no"), o.str("type")));
          break;
        case "reserve":
          out.add(hotel.reserve(o.str("guest"), o.str("type"), o.dbl("from"), o.dbl("to")));
          break;
        case "available":
          out.add(hotel.available(o.str("type"), o.dbl("from"), o.dbl("to")));
          break;
        case "cancel":
          out.add(hotel.cancel(o.str("res"), o.num("day")));
          break;
        case "checkin":
          out.add(hotel.checkIn(o.str("res"), o.num("day")));
          break;
        case "checkout":
          out.add(hotel.checkOut(o.str("res")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
