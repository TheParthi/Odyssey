import java.util.List;
import java.util.Set;

/** Picks a driver for a pickup, or null when none fits. */
public interface MatchingStrategy {
  Driver match(Point pickup, String vehicle, List<Driver> drivers, Set<String> exclude);
}
