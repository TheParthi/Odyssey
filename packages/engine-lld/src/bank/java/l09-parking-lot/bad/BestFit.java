// Planted bug: best fit uses <= when comparing sizes, so ties pick the last fitting spot instead of the first.
import java.util.List;

public class BestFit implements SpotStrategy {
  public Spot choose(List<Level> levels, Vehicle vehicle) {
    Spot best = null;
    for (Level level : levels)
      for (Spot spot : level.spots()) if (spot.fits(vehicle) && (best == null || Sizes.rank(spot.size()) <= Sizes.rank(best.size()))) best = spot;
    return best;
  }
}
