import java.util.List;

/** Cheapest car: distance if idle or already heading towards the floor; otherwise a turnaround penalty. */
public class NearestCarDispatcher implements Dispatcher {
  public Elevator pick(List<Elevator> cars, long floor, long floors) {
    Elevator best = null;
    long bestCost = Long.MAX_VALUE;
    for (Elevator car : cars) {
      if (!car.isInService()) continue;
      Elevator.Direction heading = car.heading();
      boolean towards = heading == Elevator.Direction.IDLE || (heading == Elevator.Direction.UP && floor >= car.floor()) || (heading == Elevator.Direction.DOWN && floor <= car.floor());
      long cost = Math.abs(floor - car.floor()) + (towards ? 0 : 2 * floors);
      if (cost < bestCost) {
        best = car;
        bestCost = cost;
      }
    }
    return best;
  }
}
