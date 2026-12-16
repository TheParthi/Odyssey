// Planted bug: the ranking compares size before floor, so a smaller room on another floor still beats one on the organiser's floor.
import java.util.Comparator;

/** Ranking strategy: rooms on the organiser's floor first, then the smallest, then by name. */
public class FloorFirstRanking implements Comparator<Room> {
  /** The organiser's floor, or null when not given. */
  private final Long floor;

  FloorFirstRanking(Long floor) {
    this.floor = floor;
  }

  private int near(Room r) {
    return floor != null && r.floor == floor ? 0 : 1;
  }

  public int compare(Room a, Room b) {
    if (a.capacity != b.capacity) return Long.compare(a.capacity, b.capacity);
    if (near(a) != near(b)) return near(a) - near(b);
    return a.name.compareTo(b.name);
  }
}
