import java.util.List;

/** The spot-choosing rule. Returns null when nothing fits. */
public interface SpotStrategy {
  Spot choose(List<Level> levels, Vehicle vehicle);
}
