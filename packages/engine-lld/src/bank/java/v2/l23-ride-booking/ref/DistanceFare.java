public class DistanceFare implements PricingStrategy {
  public long quote(String vehicle, long km, long surgePercent) {
    long base;
    long perKm;
    if (vehicle.equals("bike")) {
      base = 20;
      perKm = 8;
    } else if (vehicle.equals("car")) {
      base = 50;
      perKm = 15;
    } else {
      throw new IllegalArgumentException("Unknown vehicle " + vehicle);
    }
    // Math.round of a non-negative whole number divided by 100: halves round up.
    return ((base + perKm * km) * surgePercent + 50) / 100;
  }
}
