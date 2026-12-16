import java.util.ArrayList;
import java.util.List;

public class Building {
  private final long floors;
  private final Dispatcher dispatcher;
  private long time = 0;
  private final List<Elevator> cars = new ArrayList<>();
  private FireMode fire = null;

  Building(long floors, long count, Dispatcher dispatcher) {
    this.floors = floors;
    this.dispatcher = dispatcher;
    for (long i = 0; i < count; i++) cars.add(new Elevator("E" + (i + 1)));
  }

  String call(double floorValue) {
    long floor = check(floorValue);
    if (fire != null) return fire.refuse();
    Elevator car = dispatcher.pick(cars, floor, floors);
    if (car == null) return "refused: no elevator available";
    if (car.floor() == floor && car.hasNoStops()) return "call " + floor + " → " + car.id() + " (already there)";
    car.addStop(floor);
    return "call " + floor + " → " + car.id();
  }

  String go(String id, double floorValue) {
    long floor = check(floorValue);
    Elevator car = car(id);
    if (fire != null) return fire.refuse();
    if (!car.isInService()) return "refused: " + id + " is out of service";
    if (car.floor() != floor) car.addStop(floor);
    return id + " button " + floor;
  }

  String outage(String id) {
    Elevator car = car(id);
    List<Long> moved = new ArrayList<>(car.takeOutOfService());
    List<String> moves = new ArrayList<>();
    for (long stop : moved) {
      String result = call(stop);
      if (result.startsWith("refused")) {
        moves.add(stop + " unassigned");
      } else {
        int at = result.indexOf("→ ");
        moves.add(stop + " → " + (at < 0 ? "" : result.substring(at + 2)));
      }
    }
    return id + " out of service; " + (moves.isEmpty() ? "no stops" : "stops " + String.join(", ", moves));
  }

  String step(double timesValue) {
    if (timesValue != Math.floor(timesValue) || Double.isInfinite(timesValue) || timesValue < 1) throw new IllegalArgumentException("Steps must be a positive whole number");
    long times = (long) timesValue;
    List<String> events = new ArrayList<>();
    for (long i = 0; i < times; i++) {
      time += 1;
      for (Elevator car : cars) {
        Long opened = car.tick();
        if (opened != null) events.add("t" + time + ": " + car.id() + " opens at " + opened);
      }
    }
    List<String> status = new ArrayList<>();
    for (Elevator car : cars) status.add(car.id() + "@" + car.floor() + " " + (car.isInService() ? car.direction().label() : "out"));
    return (events.isEmpty() ? "no stops" : String.join("; ", events)) + " | " + String.join(", ", status);
  }

  String setFire(boolean on) {
    if (!on) {
      if (fire == null) throw new IllegalArgumentException("The building is not in fire mode");
      fire = null;
      return "fire mode off";
    }
    if (fire != null) return "already in fire mode";
    fire = new FireMode();
    List<Elevator> inService = new ArrayList<>();
    for (Elevator car : cars) if (car.isInService()) inService.add(car);
    fire.enter(inService);
    return "fire mode on";
  }

  private long check(double floor) {
    if (floor != Math.floor(floor) || Double.isInfinite(floor) || floor < 0 || floor >= floors) {
      throw new IllegalArgumentException("Floor " + Simulation.js(floor) + " is outside 0.." + (floors - 1));
    }
    return (long) floor;
  }

  private Elevator car(String id) {
    for (Elevator car : cars) if (car.id().equals(id)) return car;
    throw new IllegalArgumentException("Unknown elevator " + id);
  }
}
