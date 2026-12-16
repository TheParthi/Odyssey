public class Insurance extends AddOn {
  Insurance(PriceQuote inner) {
    super(inner);
  }

  protected String label() {
    return "insurance";
  }

  protected long extra(long days) {
    return 20 * days;
  }
}
