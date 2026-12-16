// Planted bug: the finder does not restart the run at a taken seat, so a "group" can straddle an already-held seat.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Finds N adjacent free seats in one row, scanning rows and seats in order. */
public class SeatFinder {
  public List<String> find(Show show, long count, long at) {
    Map<Character, List<Seat>> rows = new LinkedHashMap<>();
    for (Seat seat : show.seats()) {
      char row = seat.id().charAt(0);
      if (!rows.containsKey(row)) rows.put(row, new ArrayList<>());
      rows.get(row).add(seat);
    }
    for (List<Seat> seats : rows.values()) {
      List<String> run = new ArrayList<>();
      for (Seat seat : seats) {
        if (seat.isFree(at)) run.add(seat.id());
        if (run.size() == count) return run;
      }
    }
    return null;
  }
}
