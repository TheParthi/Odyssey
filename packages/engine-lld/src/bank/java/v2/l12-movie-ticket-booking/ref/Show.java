import java.util.Collection;
import java.util.Collections;
import java.util.LinkedHashMap;
import java.util.Map;

public class Show {
  private final String id;
  private final Map<String, Seat> seats = new LinkedHashMap<>();

  Show(String id, long rows, long cols, long premiumRows) {
    this.id = id;
    for (long row = 0; row < rows; row++) {
      for (long col = 1; col <= cols; col++) {
        String seatId = String.valueOf((char) (65 + row)) + col;
        seats.put(seatId, new Seat(seatId, row >= rows - premiumRows ? Seat.Tier.PREMIUM : Seat.Tier.REGULAR));
      }
    }
  }

  public String id() { return id; }
  public Collection<Seat> seats() { return Collections.unmodifiableCollection(seats.values()); }
  public int seatCount() { return seats.size(); }

  Seat seat(String seatId) {
    Seat seat = seats.get(seatId);
    if (seat == null) throw new IllegalArgumentException("Unknown seat " + seatId + " in show " + id);
    return seat;
  }
}
