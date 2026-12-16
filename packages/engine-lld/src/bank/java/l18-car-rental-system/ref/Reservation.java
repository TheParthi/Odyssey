public class Reservation {
  final String id;
  final Car car;
  final long from;
  final long to;
  final PriceQuote quote;
  Status status = Status.RESERVED;

  /** Where a reservation is in its life; prints as its label. */
  enum Status {
    RESERVED("reserved"), PICKED_UP("picked-up"), RETURNED("returned");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  Reservation(String id, Car car, long from, long to, PriceQuote quote) {
    this.id = id;
    this.car = car;
    this.from = from;
    this.to = to;
    this.quote = quote;
  }

  long days() {
    return to - from;
  }

  boolean blocks(long from, long to) {
    return status != Status.RETURNED && this.from < to && from < this.to;
  }
}
