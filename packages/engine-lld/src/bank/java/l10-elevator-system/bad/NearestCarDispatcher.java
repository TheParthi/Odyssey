// Planted bug: the dispatcher ignores direction, so a car heading away from the call gets no penalty.
import java.util.List;

/** Cheapest car: distance if idle or already heading towards the floor; otherwise a turnaround penalty. */
public class NearestCarDispatcher implements Dispatcher {
  public Elevator pick(List<Elevator> cars, long floor, long floors) {
    Elevator best = null;
    long bestCost = Long.MAX_VALUE;
    for (Elevator car : cars) {
      if (!car.isInService()) continue;
      long cost = Math.abs(floor - car.floor());
      if (cost < bestCost) {
        best = car;
        bestCost = cost;
      }
    }
    return best;
  }
}
