import java.util.List;

/** Fire mode: every car in service heads for the ground floor, and calls and buttons are refused. */
public class FireMode {
  public void enter(List<Elevator> cars) {
    for (Elevator car : cars) {
      car.clearStops();
      if (car.floor() != 0) car.addStop(0);
    }
  }

  public String refuse() {
    return "refused: fire mode";
  }
}
