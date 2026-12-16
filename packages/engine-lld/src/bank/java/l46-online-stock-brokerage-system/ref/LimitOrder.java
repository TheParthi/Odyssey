public class LimitOrder extends Order {
  final long price;

  LimitOrder(String id, Account account, String side, String symbol, long qty, long price) {
    super(id, account, side, symbol, qty);
    this.price = price;
  }

  boolean crosses(long p) {
    return "buy".equals(side) ? p <= price : p >= price;
  }

  boolean canRest() {
    return true;
  }

  long cashPerShare() {
    return "buy".equals(side) ? price : 0;
  }

  String describe() {
    return side + " " + qty + " " + symbol + " @ " + price;
  }
}
