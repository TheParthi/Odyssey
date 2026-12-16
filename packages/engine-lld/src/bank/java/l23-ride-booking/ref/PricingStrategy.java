/** Prices a trip. */
public interface PricingStrategy {
  long quote(String vehicle, long km, long surgePercent);
}
