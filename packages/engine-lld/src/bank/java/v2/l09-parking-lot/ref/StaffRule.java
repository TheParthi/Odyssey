import java.util.ArrayList;
import java.util.List;

/** On weekdays level 1 is for staff only: the levels a vehicle may use, before a strategy chooses. */
public class StaffRule {
  private boolean weekday = false;

  void setWeekday(boolean weekday) { this.weekday = weekday; }

  public List<Level> levelsFor(List<Level> levels, Vehicle vehicle) {
    if (!weekday || vehicle.isStaff()) return levels;
    List<Level> open = new ArrayList<>();
    for (Level level : levels) if (level.number() != 1) open.add(level);
    return open;
  }
}
