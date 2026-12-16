public class Trade {
  private final LimitOrder maker;
  private final long qty;
  private final long price;

  Trade(LimitOrder maker, long qty, long price) {
    this.maker = maker;
    this.qty = qty;
    this.price = price;
  }

  String text() {
    return qty + " @ " + price + " (" + maker.id + ")";
  }
}
