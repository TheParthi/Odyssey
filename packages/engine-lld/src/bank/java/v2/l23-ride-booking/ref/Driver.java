import java.util.ArrayList;
import java.util.List;

public class Driver {
  final String id;
  Point at;
  final String vehicle;
  boolean available = true;
  private final List<Long> ratings = new ArrayList<>();

  Driver(String id, Point at, String vehicle) {
    this.id = id;
    this.at = at;
    this.vehicle = vehicle;
  }

  /** The average rating; a driver with none counts as 0. */
  double average() {
    if (ratings.isEmpty()) return 0;
    long sum = 0;
    for (long r : ratings) sum += r;
    return (double) sum / ratings.size();
  }

  String rate(long stars) {
    ratings.add(stars);
    long sum = 0;
    for (long r : ratings) sum += r;
    long n = ratings.size();
    // The average to one decimal, rounded half up like JavaScript's toFixed(1).
    long tenths = (sum * 20 + n) / (2 * n);
    return id + " rated " + stars + " (average " + (tenths / 10) + "." + (tenths % 10) + " from " + n + ")";
  }
}
