public class ChildSeat extends AddOn {
  ChildSeat(PriceQuote inner) {
    super(inner);
  }

  protected String label() {
    return "childseat";
  }

  protected long extra(long days) {
    return 10;
  }
}
