// Planted bug: the overlap check treats stays as closed ranges, so a guest arriving on another's departure day is refused.
public class Reservation {
  final String id;
  final String guest;
  final Room room;
  final long from;
  final long to;
  final long nightly;
  private Status status = Status.BOOKED;

  /** Where a reservation is in its life; prints as its label. */
  enum Status {
    BOOKED("booked"), CANCELLED("cancelled"), CHECKED_IN("checked-in"), CHECKED_OUT("checked-out");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  Reservation(String id, String guest, Room room, long from, long to, long nightly) {
    this.id = id;
    this.guest = guest;
    this.room = room;
    this.from = from;
    this.to = to;
    this.nightly = nightly;
  }

  Status status() {
    return status;
  }

  void moveTo(Status next) {
    status = next;
  }

  long nights() {
    return to - from;
  }

  /** Stays are half-open day ranges [from, to). */
  boolean overlaps(long from, long to) {
    return status != Status.CANCELLED && status != Status.CHECKED_OUT && this.from <= to && from <= this.to;
  }
}
