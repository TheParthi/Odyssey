import java.util.ArrayList;
import java.util.List;
import java.util.Map;

public class Order {
  final String id;
  final String user;
  final Restaurant restaurant;
  final long total;
  Status status = Status.PLACED;
  /** What was asked for, and the restaurants that already rejected it: kept to place it again. */
  Map<String, Object> raw;
  List<Restaurant> excluded = new ArrayList<>();

  /** The order's life; the first six follow each other in order, CANCELLED and REJECTED are dead ends. */
  enum Status {
    PLACED, ACCEPTED, PREPARING, READY, PICKED_UP, DELIVERED, CANCELLED, REJECTED;

    /** The next step of the flow, or null at the end (or once cancelled). */
    Status next() {
      if (this == DELIVERED || this == CANCELLED || this == REJECTED) return null;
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
