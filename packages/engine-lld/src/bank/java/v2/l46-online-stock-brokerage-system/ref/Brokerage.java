import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Brokerage {
  private final Map<String, Account> accounts = new LinkedHashMap<>();
  private final Map<String, OrderBook> books = new LinkedHashMap<>();
  private final Map<String, Order> open = new LinkedHashMap<>();
  private final MatchingEngine engine = new MatchingEngine();
  private long seq = 0;

  String openAccount(String name, long cash, Map<String, Long> holdings) {
    if (accounts.containsKey(name)) throw new IllegalArgumentException("Account " + name + " exists");
    accounts.put(name, new Account(name, cash, holdings));
    StringBuilder pos = new StringBuilder();
    for (Map.Entry<String, Long> e : holdings.entrySet()) pos.append(", ").append(e.getKey()).append(" ").append(e.getValue());
    return name + " opened with " + cash + " cash" + pos;
  }

  /** price is null for a market order. */
  String place(String user, String side, String symbol, long qty, boolean qtyWhole, Long price, boolean priceWhole) {
    Account acc = account(user);
    if (!qtyWhole || qty < 1) throw new IllegalArgumentException("Quantity must be a positive integer");
    if (price != null && (!priceWhole || price < 1)) throw new IllegalArgumentException("Price must be a positive integer");
    long cashNeeded = "buy".equals(side) && price != null ? qty * price : 0;
    if (cashNeeded > acc.availableCash()) return "refused: insufficient funds (need " + cashNeeded + ", available " + acc.availableCash() + ")";
    if ("sell".equals(side) && qty > acc.availableShares(symbol)) return "refused: insufficient " + symbol + " shares (need " + qty + ", available " + acc.availableShares(symbol) + ")";
    seq += 1;
    String id = "o" + seq;
    Order order = price == null ? new MarketOrder(id, acc, side, symbol, qty) : new LimitOrder(id, acc, side, symbol, qty, price);
    acc.hold(cashNeeded, symbol, "sell".equals(side) ? qty : 0);
    OrderBook book = book(symbol);
    MatchResult r = engine.match(order, book);
    List<String> parts = new ArrayList<>();
    if (!r.trades.isEmpty()) {
      List<String> t = new ArrayList<>();
      for (Trade x : r.trades) t.add(x.text());
      parts.add("filled " + String.join(", ", t));
    }
    if (order.remaining > 0) {
      if (!r.selfTrade && order instanceof LimitOrder && order.canRest()) {
        book.add((LimitOrder) order);
        open.put(id, order);
        parts.add("resting " + order.remaining);
      } else {
        long left = order.remaining;
        release(order);
        parts.add(r.selfTrade ? "self-trade prevented, " + left + " cancelled" : !r.trades.isEmpty() ? left + " unfilled, cancelled" : "no liquidity, cancelled");
      }
    }
    return id + " " + order.describe() + ": " + String.join("; ", parts);
  }

  String cancel(String user, String id) {
    Account acc = account(user);
    Order o = open.get(id);
    if (o == null || o.remaining == 0) return "refused: " + id + " is not open";
    if (o.account != acc) return "refused: " + id + " belongs to " + o.account.name;
    book(o.symbol).remove(o);
    open.remove(id);
    long left = o.remaining;
    release(o);
    return id + " cancelled (" + left + " unfilled released)";
  }

  String bookOf(String symbol) {
    return book(symbol).describe();
  }

  String setFee(long amount, boolean amountWhole) {
    if (!amountWhole || amount < 0) throw new IllegalArgumentException("Fee must be a non-negative integer");
    engine.feePolicy = amount == 0 ? new NoFee() : new FlatFee(amount);
    return "fee " + amount + " per trade (seller pays)";
  }

  String fees() {
    return "fees collected " + engine.fees;
  }

  String portfolio(String user) {
    return account(user).summary();
  }

  void release(Order o) {
    o.account.hold(-o.remaining * o.cashPerShare(), o.symbol, "sell".equals(o.side) ? -o.remaining : 0);
    o.remaining = 0;
  }

  OrderBook book(String symbol) {
    OrderBook b = books.get(symbol);
    if (b == null) {
      b = new OrderBook(symbol);
      books.put(symbol, b);
    }
    return b;
  }

  Account account(String name) {
    Account a = accounts.get(name);
    if (a == null) throw new IllegalArgumentException("Unknown account " + name);
    return a;
  }
}
