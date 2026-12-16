// Planted bug: a driver who cancels is not recorded as declined, so re-matching can hand the trip straight back to them.
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;

public class RideService {
  private final MatchingStrategy matcher;
  private final PricingStrategy pricing;
  private final List<Driver> drivers = new ArrayList<>();
  private final List<Trip> trips = new ArrayList<>();
  private static final long CANCELLATION_FEE = 20;
  private long surgePercent = 100;

  RideService(MatchingStrategy matcher, PricingStrategy pricing) {
    this.matcher = matcher;
    this.pricing = pricing;
  }

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  /** Sets the surge multiplier (in percent) used for every later quote. */
  long setSurge(long percent) {
    surgePercent = percent;
    return surgePercent;
  }

  public String addDriver(String id, Point at, String vehicle) {
    for (Driver d : drivers) if (d.id.equals(id)) throw new IllegalArgumentException("Duplicate driver " + id);
    pricing.quote(vehicle, 0, 100);
    drivers.add(new Driver(id, at, vehicle));
    return id + ": " + vehicle + " at " + at.toString();
  }

  public String request(String rider, Point pickup, Point drop, String vehicle) {
    long km = pickup.distance(drop);
    long fare = pricing.quote(vehicle, km, surgePercent);
    Driver driver = matcher.match(pickup, vehicle, drivers, new LinkedHashSet<String>());
    if (driver == null) return "refused: no available " + vehicle;
    driver.available = false;
    Trip trip = new Trip("T" + (trips.size() + 1), rider, pickup, drop, vehicle, fare, driver);
    trips.add(trip);
    return trip.id + ": " + rider + " → " + driver.id + " (" + driver.at.distance(pickup) + " km away), " + km + " km trip, fare " + fare;
  }

  public String start(String id) {
    Trip trip = trip(id);
    if (trip.state != Trip.State.ACCEPTED) return "refused: " + id + " is " + trip.state;
    trip.state = Trip.State.STARTED;
    trip.driver.at = trip.pickup;
    return id + " started";
  }

  public String complete(String id) {
    Trip trip = trip(id);
    if (trip.state == Trip.State.ACCEPTED) return "refused: " + id + " has not started";
    if (trip.state != Trip.State.STARTED) return "refused: " + id + " is " + trip.state;
    trip.state = Trip.State.COMPLETED;
    trip.driver.at = trip.drop;
    trip.driver.available = true;
    return id + " completed; " + trip.rider + " pays " + trip.fare + "; " + trip.driver.id + " now at " + trip.drop.toString();
  }

  public String cancel(String id, String by) {
    Trip trip = trip(id);
    if (!by.equals(trip.rider) && !by.equals(trip.driver.id)) throw new IllegalArgumentException(by + " is not on " + id);
    if (trip.state == Trip.State.STARTED) return "refused: " + id + " already started";
    if (trip.state != Trip.State.ACCEPTED) return "refused: " + id + " is " + trip.state;
    trip.driver.available = true;
    if (by.equals(trip.rider)) {
      trip.state = Trip.State.CANCELLED;
      return id + " cancelled by " + by + "; fee " + CANCELLATION_FEE;
    }
    // A driver cancelling is not the rider's fault: find someone else, never the same driver again.
    Driver next = matcher.match(trip.pickup, trip.vehicle, drivers, trip.declined);
    if (next == null) {
      trip.state = Trip.State.CANCELLED;
      return id + ": " + by + " cancelled; no other " + trip.vehicle + ", trip cancelled";
    }
    next.available = false;
    trip.driver = next;
    return id + ": " + by + " cancelled; reassigned to " + next.id + " (" + next.at.distance(trip.pickup) + " km away)";
  }

  public String rate(String id, double starsD) {
    if (!isInteger(starsD) || starsD < 1 || starsD > 5) throw new IllegalArgumentException("Stars must be 1 to 5");
    Trip trip = trip(id);
    if (trip.state != Trip.State.COMPLETED) return "refused: " + id + " is not completed";
    if (trip.rated) return "refused: " + id + " was already rated";
    trip.rated = true;
    return trip.driver.rate((long) starsD);
  }

  private Trip trip(String id) {
    for (Trip t : trips) if (t.id.equals(id)) return t;
    throw new IllegalArgumentException("Unknown trip " + id);
  }
}
