// Planted bug: the gold members' part of the queue is taken from the whole waitlist, so a gold passenger waiting for another cabin is promoted into this one.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class ReservationSystem {
  private final SeatAssignment assignment;
  private final RefundPolicy refunds;
  private final Map<String, Flight> flights = new LinkedHashMap<>();
  private final List<Booking> bookings = new ArrayList<>();

  ReservationSystem(SeatAssignment assignment, RefundPolicy refunds) {
    this.assignment = assignment;
    this.refunds = refunds;
  }

  public String addFlight(Flight f) {
    if (flights.containsKey(f.id)) throw new IllegalArgumentException("Duplicate flight " + f.id);
    flights.put(f.id, f);
    long biz = 0;
    for (Seat s : f.seats) if (s.cabin.equals("business")) biz++;
    return f.id + " " + f.route + ": " + f.seats.size() + " seats (" + biz + " business), economy " + f.fare("economy") + ", business " + f.fare("business");
  }

  /** seatCode or cabin is null when not given; exactly one must be given. */
  public String book(String passenger, String flightId, String seatCode, String cabin, String tier) {
    Flight f = flight(flightId);
    if (tier != null && !tier.equals("gold") && !tier.equals("standard")) throw new IllegalArgumentException("Unknown tier " + tier);
    if ((seatCode == null) == (cabin == null)) throw new IllegalArgumentException("Give either a seat or a cabin");
    Seat chosen = seatCode == null ? null : f.seat(seatCode);
    Booking existing = null;
    for (Booking b : bookings) {
      if (b.flight == f && b.passenger.equals(passenger) && b.status != Booking.Status.CANCELLED) {
        existing = b;
        break;
      }
    }
    if (existing != null) return "refused: " + passenger + " is already booked on " + f.id + " (" + existing.id + ")";
    if (chosen != null && !chosen.isFree()) return "refused: seat " + chosen.code + " on " + f.id + " is taken";
    String wanted = chosen != null ? chosen.cabin : cabin != null ? cabin : "economy";
    Booking booking = new Booking("B" + (bookings.size() + 1), passenger, f, wanted);
    booking.gold = "gold".equals(tier);
    bookings.add(booking);
    Seat seat = chosen != null ? chosen : assignment.pick(f, wanted);
    if (seat == null) {
      // Full cabin: join the queue; nothing is charged until a seat is confirmed.
      booking.status = Booking.Status.WAITLISTED;
      f.waitlist.add(booking);
      long position = 0;
      position = queue(f, wanted).indexOf(booking) + 1;
      return booking.id + ": " + passenger + " waitlisted on " + f.id + " " + wanted + " (position " + position + ")";
    }
    booking.confirm(seat);
    return booking.id + ": " + passenger + " on " + f.id + " seat " + seat.code + " (" + wanted + ", " + booking.paid + ")";
  }

  public String change(String id, String code) {
    Booking b = booking(id);
    if (b.status != Booking.Status.CONFIRMED || b.seat == null) return "refused: " + id + " is " + b.status;
    Seat target = b.flight.seat(code);
    if (!target.isFree()) return "refused: seat " + code + " on " + b.flight.id + " is taken";
    if (b.cabin.equals("business") && target.cabin.equals("economy")) return "refused: " + id + " cannot move from business to economy online";
    String from = b.seat.code;
    long extra = b.flight.fare(target.cabin) - b.flight.fare(b.cabin);
    Seat vacated = b.seat;
    vacated.holder = null;
    target.holder = b;
    b.seat = target;
    b.paid += extra;
    String was = b.cabin;
    b.cabin = target.cabin;
    List<String> parts = new ArrayList<>();
    parts.add(extra > 0 ? id + ": seat " + from + " → " + code + " (upgrade from " + was + ", paid " + extra + ")" : id + ": seat " + from + " → " + code);
    parts.addAll(promote(b.flight, vacated.cabin));
    return String.join(" | ", parts);
  }

  public String cancel(String id, double daysD) {
    if (daysD != Math.floor(daysD) || Double.isInfinite(daysD) || daysD < 0) throw new IllegalArgumentException("Days before departure must be a whole number of at least 0");
    long daysBefore = (long) daysD;
    Booking b = booking(id);
    if (b.status == Booking.Status.CANCELLED) return "refused: " + id + " is already cancelled";
    if (b.status == Booking.Status.WAITLISTED) {
      b.status = Booking.Status.CANCELLED;
      b.flight.waitlist.remove(b);
      return id + " removed from the waitlist";
    }
    long pct = refunds.percent(daysBefore);
    long refund = b.paid * pct / 100;
    Seat seat = b.seat;
    if (seat != null) seat.holder = null;
    b.seat = null;
    b.status = Booking.Status.CANCELLED;
    List<String> parts = new ArrayList<>();
    parts.add(id + " cancelled; refund " + refund + " (" + pct + "%)");
    parts.addAll(promote(b.flight, b.cabin));
    return String.join(" | ", parts);
  }

  public String manifest(String flightId) {
    Flight f = flight(flightId);
    List<String> taken = new ArrayList<>();
    for (Seat s : f.seats) if (s.holder != null) taken.add(s.code + " " + s.holder.passenger + " " + s.holder.id);
    String list = String.join(", ", taken);
    String queue = "";
    if (!f.waitlist.isEmpty()) {
      List<String> q = new ArrayList<>();
      for (Booking b : f.waitlist) q.add(b.passenger + " " + b.id);
      queue = "; waitlist " + String.join(", ", q);
    }
    return f.id + ": " + (list.isEmpty() ? "empty" : list) + "; " + taken.size() + " of " + f.seats.size() + " seats taken" + queue;
  }

  /** A seat freed in a cabin goes to the first passenger waiting for that cabin. */
  /** The cabin's waitlist in promotion order: gold members first, then by time of joining. */
  private List<Booking> queue(Flight f, String cabin) {
    List<Booking> gold = new ArrayList<>();
    List<Booking> rest = new ArrayList<>();
    for (Booking b : f.waitlist) if (b.gold) gold.add(b);
    for (Booking b : f.waitlist) if (b.cabin.equals(cabin) && !b.gold) rest.add(b);
    gold.addAll(rest);
    return gold;
  }

  private List<String> promote(Flight f, String cabin) {
    List<String> out = new ArrayList<>();
    List<Booking> queue = queue(f, cabin);
    Booking next = queue.isEmpty() ? null : queue.get(0);
    if (next == null) return out;
    Seat seat = assignment.pick(f, cabin);
    if (seat == null) return out;
    f.waitlist.remove(next);
    next.confirm(seat);
    out.add(next.id + ": " + next.passenger + " confirmed in seat " + seat.code);
    return out;
  }

  private Flight flight(String id) {
    Flight f = flights.get(id);
    if (f == null) throw new IllegalArgumentException("Unknown flight " + id);
    return f;
  }

  private Booking booking(String id) {
    for (Booking b : bookings) if (b.id.equals(id)) return b;
    throw new IllegalArgumentException("Unknown booking " + id);
  }
}
