import java.util.LinkedHashMap;
import java.util.Map;

public class TicketOffice {
  private final Map<String, Ticket> tickets = new LinkedHashMap<>();
  private long nextNumber = 1;
  private final SpaceCounter spaces;
  private final FeePolicy pricing;

  TicketOffice(SpaceCounter spaces, FeePolicy pricing) {
    this.spaces = spaces;
    this.pricing = pricing;
  }

  public String enter(String plate, String type, long at, boolean electric) {
    if (electric && !type.equals("car")) throw new IllegalArgumentException("Only cars can be electric, not a " + type);
    if (!spaces.take(type)) return "refused: no " + type + " space";
    Ticket ticket = new Ticket("T" + (nextNumber++), plate, type, at, electric);
    tickets.put(ticket.id(), ticket);
    return "ticket " + ticket.id() + " for " + plate + " (" + type + ")";
  }

  public String exit(String id, long at) {
    Ticket ticket = tickets.get(id);
    if (ticket == null) throw new IllegalArgumentException("Unknown ticket " + id);
    if (ticket.isClosed()) throw new IllegalArgumentException("Ticket " + id + " already closed");
    if (at < ticket.inAt()) throw new IllegalArgumentException("Exit time is before entry for " + id);
    return close(ticket, pricing.fee(ticket, at));
  }

  public String lost(String plate) {
    Ticket ticket = null;
    for (Ticket candidate : tickets.values()) {
      if (candidate.plate().equals(plate) && !candidate.isClosed()) {
        ticket = candidate;
        break;
      }
    }
    if (ticket == null) throw new IllegalArgumentException("No open ticket for " + plate);
    return "lost ticket for " + plate + ": " + close(ticket, pricing.lostFee());
  }

  private String close(Ticket ticket, long amount) {
    ticket.close();
    spaces.release(ticket.type());
    return ticket.id() + " paid " + amount;
  }
}
