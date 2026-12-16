import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class BookingService {
  static final long HOLD_MINUTES = 10;

  private final TierPricing pricing;
  private final Map<String, Show> shows = new LinkedHashMap<>();
  private final Map<String, SeatHold> holds = new LinkedHashMap<>();
  private final Map<String, Booking> bookings = new LinkedHashMap<>();
  private final SeatFinder finder = new SeatFinder();
  private long holdSeq = 1;
  private long bookingSeq = 1;

  BookingService(TierPricing pricing) {
    this.pricing = pricing;
  }

  void addShow(Show show) {
    shows.put(show.id(), show);
  }

  String hold(String user, String showId, List<String> seatIds, long at) {
    if (seatIds.isEmpty()) throw new IllegalArgumentException("Choose at least one seat");
    Show show = show(showId);
    List<Seat> seats = new ArrayList<>();
    for (String seatId : seatIds) seats.add(show.seat(seatId));
    // All seats or none: check every seat before holding any.
    for (Seat seat : seats) if (!seat.isFree(at)) return "refused: " + seat.id() + " not available";
    SeatHold hold = new SeatHold("H" + holdSeq++, user, showId, seatIds, at + HOLD_MINUTES);
    for (Seat seat : seats) seat.holdFor(hold);
    holds.put(hold.id(), hold);
    long total = 0;
    for (Seat seat : seats) total += pricing.price(seat);
    return hold.id() + " held " + String.join(",", seatIds) + " for " + user + " until " + hold.expiresAt() + ", total " + total;
  }

  String confirm(String user, String holdId, long at) {
    SeatHold hold = holds.get(holdId);
    if (hold == null) throw new IllegalArgumentException("Unknown hold " + holdId);
    if (!hold.user().equals(user)) throw new IllegalArgumentException("Hold " + holdId + " belongs to another user");
    if (!hold.live(at)) return "refused: hold " + holdId + " expired";
    Show show = show(hold.showId());
    List<Seat> seats = new ArrayList<>();
    for (String seatId : hold.seatIds()) seats.add(show.seat(seatId));
    hold.confirm();
    for (Seat seat : seats) seat.bookFor(user);
    long amount = 0;
    for (Seat seat : seats) amount += pricing.price(seat);
    Booking booking = new Booking("B" + bookingSeq++, user, show.id(), hold.seatIds(), amount);
    bookings.put(booking.id(), booking);
    return booking.id() + " confirmed " + String.join(",", hold.seatIds()) + " for " + user + ", paid " + amount;
  }

  String cancel(String bookingId) {
    Booking booking = bookings.get(bookingId);
    if (booking == null) throw new IllegalArgumentException("Unknown booking " + bookingId);
    if (booking.isCancelled()) return "refused: " + bookingId + " already cancelled";
    Show show = show(booking.showId());
    for (String seatId : booking.seatIds()) show.seat(seatId).release();
    booking.cancel();
    return bookingId + " cancelled, refund " + booking.amount();
  }

  String available(String showId, long at) {
    Show show = show(showId);
    long free = 0;
    for (Seat seat : show.seats()) if (seat.isFree(at)) free++;
    return "free " + free + " of " + show.seatCount();
  }

  public String group(String user, String showId, double count, long at) {
    if (count != Math.floor(count) || count < 1) throw new IllegalArgumentException("Group size must be at least one");
    List<String> seatIds = finder.find(show(showId), (long) count, at);
    if (seatIds == null) return "refused: no " + (long) count + " seats together";
    return hold(user, showId, seatIds, at);
  }

  Show show(String id) {
    Show show = shows.get(id);
    if (show == null) throw new IllegalArgumentException("Unknown show " + id);
    return show;
  }
}
