import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.Set;

public class Elevator {
  /** Which way the car is moving; the label is what the status line prints. */
  public enum Direction {
    UP("up"), DOWN("down"), IDLE("idle");

    private final String label;

    Direction(String label) {
      this.label = label;
    }

    public String label() { return label; }
  }

  private final String id;
  private long floor = 0;
  private Direction direction = Direction.IDLE;
  private boolean inService = true;
  private final LinkedHashSet<Long> stops = new LinkedHashSet<>();

  Elevator(String id) {
    this.id = id;
  }

  public String id() { return id; }
  public long floor() { return floor; }
  public Direction direction() { return direction; }
  public boolean isInService() { return inService; }
  public Set<Long> stops() { return Collections.unmodifiableSet(stops); }
  public boolean hasNoStops() { return stops.isEmpty(); }
  void addStop(long stop) { stops.add(stop); }
  void clearStops() { stops.clear(); }

  /** Takes the car out of service and hands back the stops it had, in order. */
  Set<Long> takeOutOfService() {
    inService = false;
    Set<Long> dropped = new LinkedHashSet<>(stops);
    stops.clear();
    direction = Direction.IDLE;
    return dropped;
  }

  /** The direction it will move next: keep going while stops lie ahead (SCAN), else turn, else rest. */
  Direction heading() {
    if (stops.isEmpty()) return Direction.IDLE;
    boolean above = false;
    boolean below = false;
    for (long stop : stops) {
      if (stop > floor) above = true;
      if (stop < floor) below = true;
    }
    if (direction == Direction.UP && above) return Direction.UP;
    if (direction == Direction.DOWN && below) return Direction.DOWN;
    long nearest = floor;
    boolean found = false;
    for (long stop : stops) {
      if (!found) {
        nearest = stop;
        found = true;
        continue;
      }
      long stopDistance = Math.abs(stop - floor);
      long nearestDistance = Math.abs(nearest - floor);
      if (stopDistance < nearestDistance || (stopDistance == nearestDistance && stop < nearest)) nearest = stop;
    }
    return nearest > floor ? Direction.UP : Direction.DOWN;
  }

  /** Moves one floor. Returns the floor it opened at, or null if it did not stop. */
  Long tick() {
    direction = heading();
    if (direction == Direction.IDLE) return null;
    floor += direction == Direction.UP ? 1 : -1;
    if (!stops.remove(floor)) return null;
    if (stops.isEmpty()) direction = Direction.IDLE;
    return floor;
  }
}
