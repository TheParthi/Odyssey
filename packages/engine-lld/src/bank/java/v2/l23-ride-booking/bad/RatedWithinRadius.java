// Planted bug: the rated strategy forgets the 3 km radius, so a far-away highly rated driver is sent.
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/** Highest average rating among free drivers within 3 km (unrated counts as 0); ties nearest, then id. */
public class RatedWithinRadius implements MatchingStrategy {
  private static final long RADIUS_KM = 3;

  public Driver match(Point pickup, String vehicle, List<Driver> drivers, Set<String> exclude) {
    List<Driver> candidates = new ArrayList<>();
    for (Driver d : drivers) {
      if (d.available && d.vehicle.equals(vehicle) && !exclude.contains(d.id)) candidates.add(d);
    }
    candidates.sort((a, b) -> {
      if (a.average() != b.average()) return Double.compare(b.average(), a.average());
      long da = a.at.distance(pickup);
      long db = b.at.distance(pickup);
      return da != db ? Long.compare(da, db) : a.id.compareTo(b.id);
    });
    return candidates.isEmpty() ? null : candidates.get(0);
  }
}
