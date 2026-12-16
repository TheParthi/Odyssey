// Planted bug: the checkout total is recomputed from the first night rate, so weekend nights are lost from the final bill.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Hotel {
  private final RateCard rates;
  private final TwoDayPolicy policy;
  private final List<Room> rooms = new ArrayList<>();
  private final Map<String, Reservation> reservations = new LinkedHashMap<>();
  private long seq = 1;

  Hotel(RateCard rates, TwoDayPolicy policy) {
    this.rates = rates;
    this.policy = policy;
  }

  RateCard rates() { return rates; }

  String addRoom(String no, String type) {
    for (Room r : rooms) if (r.no.equals(no)) throw new IllegalArgumentException("Room " + no + " already exists");
    rooms.add(new Room(no, rates.parse(type)));
    return "room " + no;
  }

  List<Room> freeRooms(String type, double from, double to) {
    if (!whole(from) || !whole(to) || to <= from) throw new IllegalArgumentException("Stay must be at least one night");
    List<Room> free = new ArrayList<>();
    for (Room room : rooms) {
      if (!room.type.equals(type)) continue;
      boolean busy = false;
      for (Reservation r : reservations.values()) if (r.room == room && r.overlaps((long) from, (long) to)) busy = true;
      if (!busy) free.add(room);
    }
    return free;
  }

  String reserve(String guest, String typeName, double fromValue, double toValue) {
    String type = rates.parse(typeName);
    List<Room> free = freeRooms(type, fromValue, toValue);
    long from = (long) fromValue;
    long to = (long) toValue;
    if (free.isEmpty()) return "refused: no " + type + " free for days " + from + "–" + to;
    Room room = free.get(0);
    Reservation r = new Reservation("R" + seq++, guest, room, from, to, rates.price(type, from), rates.stay(type, from, to));
    reservations.put(r.id, r);
    return r.id + ": room " + room.no + " (" + type + ") days " + from + "–" + to + ", " + r.nights() + " nights, " + r.total;
  }

  String available(String typeName, double from, double to) {
    return freeRooms(rates.parse(typeName), from, to).size() + " free";
  }

  String cancel(String id, long day) {
    Reservation r = get(id);
    if (r.status() != Reservation.Status.BOOKED) return "refused: " + id + " is " + r.status();
    r.moveTo(Reservation.Status.CANCELLED);
    return id + " cancelled, fee " + policy.fee(r, day);
  }

  String checkIn(String id, long day) {
    Reservation r = get(id);
    if (r.status() != Reservation.Status.BOOKED) return "refused: " + id + " is " + r.status();
    if (day != r.from) return "refused: " + id + " starts on day " + r.from;
    r.moveTo(Reservation.Status.CHECKED_IN);
    return id + " checked in";
  }

  String checkOut(String id) {
    Reservation r = get(id);
    if (r.status() != Reservation.Status.CHECKED_IN) return "refused: " + id + " is " + r.status();
    r.moveTo(Reservation.Status.CHECKED_OUT);
    return id + " checked out, total " + (r.nights() * r.nightly);
  }

  private Reservation get(String id) {
    Reservation r = reservations.get(id);
    if (r == null) throw new IllegalArgumentException("Unknown reservation " + id);
    return r;
  }

  private static boolean whole(double d) {
    return d == Math.floor(d) && !Double.isInfinite(d);
  }
}
