// Planted bug: the promotion makes every second pen free instead of every third.
import java.util.Map;

/** A line-level deal: every third unit of one product is free. */
public class BuyTwoGetOneFree {
  private final String sku;

  BuyTwoGetOneFree(String sku) {
    this.sku = sku;
  }

  public long discount(Map<String, CartLine> lines) {
    CartLine line = lines.get(sku);
    if (line == null) return 0;
    return (line.qty() / 2) * line.product().price();
  }
}
