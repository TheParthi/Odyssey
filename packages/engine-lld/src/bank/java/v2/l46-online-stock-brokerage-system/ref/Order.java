public abstract class Order {
  final String id;
  final Account account;
  final String side;
  final String symbol;
  final long qty;
  long remaining;

  Order(String id, Account account, String side, String symbol, long qty) {
    this.id = id;
    this.account = account;
    this.side = side;
    this.symbol = symbol;
    this.qty = qty;
    this.remaining = qty;
  }

  abstract boolean crosses(long price);

  abstract boolean canRest();

  /** Cash held per share for a buy (0 when the price is not known in advance). */
  abstract long cashPerShare();

  abstract String describe();
}
