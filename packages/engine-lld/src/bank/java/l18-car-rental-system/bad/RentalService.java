// Planted bug: returning a car does not check it was picked up, so a reservation can be returned while still only reserved.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class RentalService {
  private final List<Car> cars = new ArrayList<>();
  private final Map<String, Reservation> reservations = new LinkedHashMap<>();
  private long seq = 1;

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  public String addCar(String plate, String type) {
    for (Car c : cars) if (c.plate.equals(plate)) throw new IllegalArgumentException("Car " + plate + " already exists");
    cars.add(new Car(plate, DailyRate.carType(type)));
    return "car " + plate;
  }

  public String reserve(String customer, String typeName, double fromD, double toD, List<String> addons) {
    String type = DailyRate.carType(typeName);
    if (!isInteger(fromD) || !isInteger(toD) || toD <= fromD) throw new IllegalArgumentException("A rental is at least one day");
    long from = (long) fromD;
    long to = (long) toD;
    PriceQuote quote = new DailyRate(type);
    for (String a : addons) quote = AddOn.wrap(a, quote);
    Car car = null;
    for (Car c : cars) {
      if (!c.type.equals(type) || c.inMaintenance) continue;
      boolean busy = false;
      for (Reservation r : reservations.values()) if (r.car == c && r.blocks(from, to)) busy = true;
      if (!busy) {
        car = c;
        break;
      }
    }
    if (car == null) return "refused: no " + type + " free for days " + from + "–" + to;
    Reservation r = new Reservation("K" + (seq++), car, from, to, quote);
    reservations.put(r.id, r);
    long days = r.days();
    return r.id + " for " + customer + ": " + car.plate + " (" + type + ") days " + from + "–" + to + ", " + quote.cost(days) + " [" + String.join(" + ", quote.parts(days)) + "]";
  }

  public String pickup(String id) {
    Reservation r = get(id);
    if (r.status != Reservation.Status.RESERVED) return "refused: " + id + " is " + r.status;
    r.status = Reservation.Status.PICKED_UP;
    return id + " picked up " + r.car.plate;
  }

  public String giveBack(String id, long day) {
    Reservation r = get(id);
    r.status = Reservation.Status.RETURNED;
    long base = r.quote.cost(r.days());
    long late = Math.max(0, day - r.to);
    // Late days cost one and a half times the car's daily rate (every daily rate is even, so this stays whole).
    long fee = late * DailyRate.daily(r.car.type) * 3 / 2;
    return late == 0 ? id + " returned on time, total " + base : id + " returned " + late + " days late, total " + (base + fee);
  }

  public String maintenance(String plate) {
    for (Car c : cars) {
      if (c.plate.equals(plate)) {
        c.inMaintenance = true;
        return plate + " in maintenance";
      }
    }
    throw new IllegalArgumentException("Unknown car " + plate);
  }

  private Reservation get(String id) {
    Reservation r = reservations.get(id);
    if (r == null) throw new IllegalArgumentException("Unknown reservation " + id);
    return r;
  }
}
