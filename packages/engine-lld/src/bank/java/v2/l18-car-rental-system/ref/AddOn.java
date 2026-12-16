import java.util.List;

/** Decorator: an add-on wraps another quote and adds its own charge. */
public abstract class AddOn implements PriceQuote {
  protected final PriceQuote inner;

  AddOn(PriceQuote inner) {
    this.inner = inner;
  }

  protected abstract String label();

  protected abstract long extra(long days);

  public long cost(long days) {
    return inner.cost(days) + extra(days);
  }

  public List<String> parts(long days) {
    List<String> out = inner.parts(days);
    out.add(label() + " " + extra(days));
    return out;
  }

  /** Factory map: turns an add-on name into a wrapper. */
  static PriceQuote wrap(String name, PriceQuote quote) {
    if (name.equals("insurance")) return new Insurance(quote);
    if (name.equals("gps")) return new Gps(quote);
    if (name.equals("childseat")) return new ChildSeat(quote);
    throw new IllegalArgumentException("Unknown add-on " + name);
  }
}
