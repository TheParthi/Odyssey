import java.util.ArrayList;
import java.util.List;

public class WindowFirst implements SeatAssignment {
  public Seat pick(Flight flight, String cabin) {
    List<Seat> free = new ArrayList<>();
    for (Seat s : flight.seats) if (s.cabin.equals(cabin) && s.isFree()) free.add(s);
    for (Seat s : free) if (s.window) return s;
    return free.isEmpty() ? null : free.get(0);
  }
}
