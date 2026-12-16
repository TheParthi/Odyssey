public class MarketOrder extends Order {
  MarketOrder(String id, Account account, String side, String symbol, long qty) {
    super(id, account, side, symbol, qty);
  }

  boolean crosses(long p) {
    return true;
  }

  boolean canRest() {
    return false;
  }

  long cashPerShare() {
    return 0;
  }

  String describe() {
    return "market " + side + " " + qty + " " + symbol;
  }
}
