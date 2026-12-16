// Planted bug: new holds skip the waitlist when enough tickets are free, breaking first-come-first-served order.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class BookingService {
  static final long HOLD_MINUTES = 10;
  static final long PER_CUSTOMER = 4;

  private final Map<String, EventListing> events = new LinkedHashMap<>();
  private final Map<String, Hold> holds = new LinkedHashMap<>();
  private long clock = 0;
  private final EarlyBirdPricing pricing;
  private final PercentFee refunds;

  BookingService(EarlyBirdPricing pricing, PercentFee refunds) {
    this.pricing = pricing;
    this.refunds = refunds;
  }

  String addEvent(EventListing e) {
    if (events.containsKey(e.id)) throw new IllegalArgumentException("Duplicate event " + e.id);
    events.put(e.id, e);
    List<String> parts = new ArrayList<>();
    for (TicketType t : e.types.values()) {
      TypeSpec s = t.spec;
      parts.add(s.name + " " + s.capacity + " (" + (s.early > 0 ? "first " + s.early + " at " + s.earlyPrice + ", then " + s.price : String.valueOf(s.price)) + ")");
    }
    return e.id + ": " + String.join(", ", parts);
  }

  String hold(String id, String customer, String eventId, String typeName, long qty, boolean qtyWhole, long at, boolean atWhole) {
    advance(at, atWhole);
    if (holds.containsKey(id)) throw new IllegalArgumentException("Duplicate hold " + id);
    if (!qtyWhole || qty < 1) throw new IllegalArgumentException("Quantity must be a positive whole number");
    EventListing e = event(eventId);
    TicketType ty = e.type(typeName);
    if (e.cancelled) return "refused: " + eventId + " is cancelled";
    long has = 0;
    for (Hold h : holds.values()) if (h.customer.equals(customer) && h.type == ty && h.counts()) has += h.qty;
    if (has + qty > PER_CUSTOMER) return "refused: " + customer + " may have at most " + PER_CUSTOMER + " " + typeName + " tickets for " + eventId + " (has " + has + ")";
    Hold h = new Hold(id, customer, e, ty, qty);
    holds.put(id, h);
    // Strict FIFO: if anyone is already waiting, newcomers queue behind them even when a few tickets are free.
    if (ty.available() < qty) {
      h.state = Hold.State.WAITLISTED;
      ty.waitlist.add(h);
      return id + ": " + customer + " waitlisted for " + qty + " " + typeName + " (position " + ty.waitlist.size() + ")";
    }
    grant(h, at);
    return id + ": " + customer + " holds " + qty + " " + typeName + " for " + h.amount + " until " + h.until;
  }

  String pay(String id, long at, boolean atWhole) {
    advance(at, atWhole);
    Hold h = find(id);
    if (h.state != Hold.State.HELD) return "refused: " + id + " is " + h.state;
    if (at >= h.until) return "refused: " + id + " expired at " + h.until;
    h.state = Hold.State.PAID;
    return id + " paid " + h.amount;
  }

  String refund(String id, long at, boolean atWhole) {
    advance(at, atWhole);
    Hold h = find(id);
    if (h.state != Hold.State.PAID) return "refused: " + id + " is not paid";
    h.state = Hold.State.REFUNDED;
    h.type.issued -= h.qty;
    long back = refunds.refund(h.amount);
    long fee = h.amount - back == 0 ? 0 : (long) Math.floor((double) ((h.amount - back) * 100) / (double) h.amount + 0.5);
    List<String> parts = new ArrayList<>();
    parts.add(id + " refunded " + back + " (" + fee + "% fee)");
    parts.addAll(promote(h.type, at));
    return String.join(" | ", parts);
  }

  String tick(long at, boolean atWhole) {
    advance(at, atWhole);
    List<String> out = new ArrayList<>();
    List<Hold> due = new ArrayList<>();
    for (Hold x : holds.values()) if (x.state == Hold.State.HELD && x.until <= at) due.add(x);
    for (Hold h : due) {
      h.state = Hold.State.EXPIRED;
      h.type.issued -= h.qty;
      out.add(h.id + " expired: " + h.qty + " " + h.type.spec.name + " released");
      out.addAll(promote(h.type, at));
    }
    return out.isEmpty() ? "nothing expired" : String.join(" | ", out);
  }

  String cancelEvent(String eventId, long at, boolean atWhole) {
    advance(at, atWhole);
    EventListing e = event(eventId);
    if (e.cancelled) return "refused: " + eventId + " is already cancelled";
    e.cancelled = true;
    long count = 0;
    long total = 0;
    for (Hold h : holds.values()) {
      if (h.event != e) continue;
      if (h.state == Hold.State.PAID) {
        count += 1;
        total += h.amount;
        h.state = Hold.State.REFUNDED;
      } else if (h.state == Hold.State.HELD || h.state == Hold.State.WAITLISTED) h.state = Hold.State.CANCELLED;
    }
    // The organiser cancelled, so buyers get everything back: no fee.
    return eventId + " cancelled: " + count + " booking" + (count == 1 ? "" : "s") + " refunded in full (" + total + ")";
  }

  /** Released tickets go to the head of the waitlist, in order, while the head's request fits. */
  private List<String> promote(TicketType ty, long at) {
    List<String> out = new ArrayList<>();
    while (!ty.waitlist.isEmpty() && ty.waitlist.peekFirst().qty <= ty.available()) {
      Hold head = ty.waitlist.pollFirst();
      grant(head, at);
      out.add(head.id + ": " + head.customer + " now holds " + head.qty + " " + ty.spec.name + " for " + head.amount + " until " + head.until);
    }
    return out;
  }

  private void grant(Hold h, long at) {
    h.amount = pricing.price(h.type, h.qty);
    h.type.issued += h.qty;
    h.state = Hold.State.HELD;
    h.until = at + HOLD_MINUTES;
  }

  private void advance(long at, boolean atWhole) {
    if (!atWhole || at < clock) throw new IllegalArgumentException("Time must not go backwards");
    clock = at;
  }

  private EventListing event(String id) {
    EventListing e = events.get(id);
    if (e == null) throw new IllegalArgumentException("Unknown event " + id);
    return e;
  }

  private Hold find(String id) {
    Hold h = holds.get(id);
    if (h == null) throw new IllegalArgumentException("Unknown hold " + id);
    return h;
  }
}
