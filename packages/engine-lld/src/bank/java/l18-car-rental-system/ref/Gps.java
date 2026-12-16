public class Gps extends AddOn {
  Gps(PriceQuote inner) {
    super(inner);
  }

  protected String label() {
    return "gps";
  }

  protected long extra(long days) {
    return 5 * days;
  }
}
