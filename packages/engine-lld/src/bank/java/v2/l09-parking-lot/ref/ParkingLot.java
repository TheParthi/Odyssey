import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class ParkingLot {
  private final List<Level> levels;
  private final Map<String, Spot> parked = new HashMap<>();
  private SpotStrategy strategy = new BestFit();
  private final StaffRule rule = new StaffRule();

  ParkingLot(List<Level> levels) {
    this.levels = levels;
  }

  void setStrategy(SpotStrategy next) { strategy = next; }
  StaffRule rule() { return rule; }

  public String park(Vehicle vehicle) {
    if (parked.containsKey(vehicle.plate())) throw new IllegalArgumentException(vehicle.plate() + " is already parked");
    Spot spot = strategy.choose(rule.levelsFor(levels, vehicle), vehicle);
    if (spot == null) return "refused: no spot for " + vehicle.size();
    spot.occupy(vehicle);
    parked.put(vehicle.plate(), spot);
    return vehicle.plate() + " → " + spot.id() + " (" + spot.size() + ")";
  }

  public String leave(String plate) {
    Spot spot = parked.get(plate);
    if (spot == null) throw new IllegalArgumentException(plate + " is not parked here");
    spot.vacate();
    parked.remove(plate);
    return plate + " left " + spot.id();
  }

  public String board() {
    List<String> free = new ArrayList<>();
    for (Sizes.Size size : Sizes.Size.values()) {
      long count = 0;
      for (Level level : levels) for (Spot spot : level.spots()) if (spot.size() == size && spot.isFree()) count++;
      free.add(size + ":" + count);
    }
    return "free " + String.join(" ", free);
  }
}
