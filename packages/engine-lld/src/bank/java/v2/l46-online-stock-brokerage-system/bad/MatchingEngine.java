// Planted bug: the fee is charged once per order instead of once per trade, so an order filled by two trades pays one fee.
import java.util.ArrayList;
import java.util.List;

public class MatchingEngine {
  FeePolicy feePolicy = new NoFee();
  long fees = 0;
  private final java.util.Set<Order> feePaid = new java.util.HashSet<>();

  MatchResult match(Order incoming, OrderBook book) {
    List<Trade> trades = new ArrayList<>();
    List<LimitOrder> resting = book.opposite(incoming.side);
    while (incoming.remaining > 0) {
      if (resting.isEmpty()) break;
      LimitOrder best = resting.get(0);
      if (!incoming.crosses(best.price)) break;
      // Self-trade prevention: never trade with yourself; the newer order's remainder is cancelled.
      if (best.account == incoming.account) return new MatchResult(trades, true);
      long qty = Math.min(incoming.remaining, best.remaining);
      if ("buy".equals(incoming.side) && incoming.cashPerShare() == 0) qty = Math.min(qty, Math.floorDiv(incoming.account.availableCash(), best.price));
      if (qty == 0) break;
      settle(incoming, best, qty, best.price);
      trades.add(new Trade(best, qty, best.price));
      if (best.remaining == 0) book.remove(best);
    }
    return new MatchResult(trades, false);
  }

  // Trades happen at the resting (maker) order's price.
  void settle(Order a, Order b, long qty, long price) {
    Order buy = "buy".equals(a.side) ? a : b;
    Order sell = "buy".equals(a.side) ? b : a;
    buy.account.settle(buy.symbol, -qty * price, qty, qty * buy.cashPerShare(), 0);
    long fee = feePaid.contains(sell) ? 0 : feePolicy.charge(qty * price);
    feePaid.add(sell);
    fees += fee;
    sell.account.settle(sell.symbol, qty * price - fee, -qty, 0, qty);
    a.remaining -= qty;
    b.remaining -= qty;
  }
}
