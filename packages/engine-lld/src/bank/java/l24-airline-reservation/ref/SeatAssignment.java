/** Chooses a free seat in a cabin when the passenger did not pick one; null when the cabin is full. */
public interface SeatAssignment {
  Seat pick(Flight flight, String cabin);
}
