import java.util.ArrayList;
import java.util.List;
import java.util.Set;

public class NearestDriver implements MatchingStrategy {
  public Driver match(Point pickup, String vehicle, List<Driver> drivers, Set<String> exclude) {
    List<Driver> candidates = new ArrayList<>();
    for (Driver d : drivers) if (d.available && d.vehicle.equals(vehicle) && !exclude.contains(d.id)) candidates.add(d);
    candidates.sort((a, b) -> {
      long da = a.at.distance(pickup);
      long db = b.at.distance(pickup);
      return da != db ? Long.compare(da, db) : a.id.compareTo(b.id);
    });
    return candidates.isEmpty() ? null : candidates.get(0);
  }
}
