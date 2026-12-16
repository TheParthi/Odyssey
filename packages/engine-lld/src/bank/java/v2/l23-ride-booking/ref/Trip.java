import java.util.LinkedHashSet;
import java.util.Set;

public class Trip {
  final String id;
  final String rider;
  final Point pickup;
  final Point drop;
  final String vehicle;
  final long fare;
  Driver driver;
  State state = State.ACCEPTED;
  boolean rated = false;
  final Set<String> declined = new LinkedHashSet<>();

  Trip(String id, String rider, Point pickup, Point drop, String vehicle, long fare, Driver driver) {
    this.id = id;
    this.rider = rider;
    this.pickup = pickup;
    this.drop = drop;
    this.vehicle = vehicle;
    this.fare = fare;
    this.driver = driver;
  }

  void decline(String driverId) {
    declined.add(driverId);
  }

  /** A trip's life; prints as its label. */
  enum State {
    ACCEPTED("accepted"), STARTED("started"), COMPLETED("completed"), CANCELLED("cancelled");

    private final String label;

    State(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }
}
