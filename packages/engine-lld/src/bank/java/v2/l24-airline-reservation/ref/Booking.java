public class Booking {
  /** Where a booking stands; prints in lower case. */
  enum Status {
    CONFIRMED("confirmed"), WAITLISTED("waitlisted"), CANCELLED("cancelled");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  final String id;
  final String passenger;
  final Flight flight;
  String cabin;
  Status status = Status.CONFIRMED;
  long paid = 0;
  Seat seat = null;
  /** A gold member jumps the waitlist. */
  boolean gold = false;

  Booking(String id, String passenger, Flight flight, String cabin) {
    this.id = id;
    this.passenger = passenger;
    this.flight = flight;
    this.cabin = cabin;
  }

  void confirm(Seat seat) {
    seat.holder = this;
    this.seat = seat;
    this.status = Status.CONFIRMED;
    this.paid = flight.fare(seat.cabin);
  }
}
