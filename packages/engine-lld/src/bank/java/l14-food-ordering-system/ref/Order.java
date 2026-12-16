public class Order {
  final String id;
  final String user;
  final Restaurant restaurant;
  final long total;
  Status status = Status.PLACED;

  /** The order's life; the first six follow each other in order, CANCELLED is a dead end. */
  enum Status {
    PLACED, ACCEPTED, PREPARING, READY, PICKED_UP, DELIVERED, CANCELLED;

    /** The next step of the flow, or null at the end (or once cancelled). */
    Status next() {
      if (this == DELIVERED || this == CANCELLED) return null;
      return values()[ordinal() + 1];
    }
  }

  Order(String id, String user, Restaurant restaurant, long total) {
    this.id = id;
    this.user = user;
    this.restaurant = restaurant;
    this.total = total;
  }
}
