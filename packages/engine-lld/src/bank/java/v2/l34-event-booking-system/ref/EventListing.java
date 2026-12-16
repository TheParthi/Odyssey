import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class EventListing {
  boolean cancelled = false;
  final Map<String, TicketType> types = new LinkedHashMap<>();
  final String id;

  EventListing(String id, List<Op> specs) {
    this.id = id;
    String[] keys = {"capacity", "early", "earlyPrice", "price"};
    for (Op s : specs) {
      for (String k : keys) {
        if (!s.has(k) || !(s.raw(k) instanceof Long || s.raw(k) instanceof Double) || !s.isWhole(k) || s.num(k) < 0) {
          throw new IllegalArgumentException("Capacities and prices must be whole numbers");
        }
      }
      if (s.num("early") > s.num("capacity")) throw new IllegalArgumentException("Early-bird tickets cannot exceed capacity");
      types.put(s.str("name"), new TicketType(new TypeSpec(s.str("name"), s.num("capacity"), s.num("early"), s.num("earlyPrice"), s.num("price"))));
    }
  }

  TicketType type(String name) {
    TicketType ty = types.get(name);
    if (ty == null) throw new IllegalArgumentException("Unknown ticket type " + name + " for " + id);
    return ty;
  }
}
