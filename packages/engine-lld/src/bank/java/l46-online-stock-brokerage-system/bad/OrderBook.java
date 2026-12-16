// Planted bug: a new order is placed ahead of older orders at the same price, breaking time priority.
import java.util.ArrayList;
import java.util.List;

public class OrderBook {
  private final String symbol;
  private final List<LimitOrder> bids = new ArrayList<>();
  private final List<LimitOrder> asks = new ArrayList<>();

  OrderBook(String symbol) {
    this.symbol = symbol;
  }

  private static boolean better(LimitOrder a, LimitOrder o) {
    return "buy".equals(o.side) ? a.price > o.price : a.price < o.price;
  }

  void add(LimitOrder o) {
    List<LimitOrder> list = "buy".equals(o.side) ? bids : asks;
    // Insert after every order at a better or equal price: equal prices keep arrival order (time priority).
    int i = 0;
    while (i < list.size() && better(list.get(i), o)) i += 1;
    list.add(i, o);
  }

  List<LimitOrder> opposite(String side) {
    return "buy".equals(side) ? asks : bids;
  }

  boolean remove(Order o) {
    List<LimitOrder> list = "buy".equals(o.side) ? bids : asks;
    return list.remove(o);
  }

  private static String show(List<LimitOrder> l) {
    if (l.isEmpty()) return "none";
    List<String> parts = new ArrayList<>();
    for (LimitOrder o : l) parts.add(o.remaining + " @ " + o.price + " (" + o.id + ")");
    return String.join(", ", parts);
  }

  String describe() {
    return symbol + " bids: " + show(bids) + "; asks: " + show(asks);
  }
}
