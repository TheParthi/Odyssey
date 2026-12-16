import java.util.List;

/** Decorator around the whole chain: 10% off everything when the rental is 7 days or more. */
public class LongRentalDiscount implements PriceQuote {
  private final PriceQuote inner;

  LongRentalDiscount(PriceQuote inner) {
    this.inner = inner;
  }

  private long off(long days) {
    return days >= 7 ? Math.round(inner.cost(days) * 0.1) : 0;
  }

  public long cost(long days) {
    return inner.cost(days) - off(days);
  }

  public List<String> parts(long days) {
    List<String> out = inner.parts(days);
    long off = off(days);
    if (off != 0) out.add("discount -" + off);
    return out;
  }
}
