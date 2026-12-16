import java.util.List;

public class FirstFit implements SpotStrategy {
  public Spot choose(List<Level> levels, Vehicle vehicle) {
    for (Level level : levels) for (Spot spot : level.spots()) if (spot.fits(vehicle)) return spot;
    return null;
  }
}
