// Planted bug: entering fire mode adds the ground floor but keeps the cars' other stops, so cars still serve old calls.
import java.util.List;

/** Fire mode: every car in service heads for the ground floor, and calls and buttons are refused. */
public class FireMode {
  public void enter(List<Elevator> cars) {
    for (Elevator car : cars) {
      if (car.floor() != 0) car.addStop(0);
    }
  }

  public String refuse() {
    return "refused: fire mode";
  }
}
