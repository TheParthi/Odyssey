// Planted bug: every order gets the premium 30-day policy, so ordinary customers can return after their 7 days.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class OrderService {
  private final Inventory inventory = new Inventory();
  private final Map<String, Order> orders = new HashMap<>();
  private final Map<String, Shipment> shipments = new LinkedHashMap<>();
  private final ReturnPolicy returns;
  private final ReturnPolicy premiumReturns;

  OrderService(ReturnPolicy returns, ReturnPolicy premiumReturns) {
    this.returns = returns;
    this.premiumReturns = premiumReturns;
  }

  Inventory inventory() {
    return inventory;
  }

  static String list(List<SkuQty> lines) {
    List<String> parts = new ArrayList<>();
    for (SkuQty l : lines) parts.add(l.qty + " " + l.sku);
    return String.join(", ", parts);
  }

  static void positive(long qty, boolean whole) {
    if (!whole || qty < 1) throw new IllegalArgumentException("Quantity must be a positive whole number");
  }

  public String place(String id, List<SkuQty> lines, boolean premium) {
    if (orders.containsKey(id)) throw new IllegalArgumentException("Duplicate order " + id);
    if (lines.isEmpty()) throw new IllegalArgumentException("An order needs at least one line");
    for (SkuQty l : lines) {
      positive(l.qty, l.whole);
      StockItem it = inventory.get(l.sku);
      if (it.available() < l.qty) return "refused: only " + it.available() + " " + l.sku + " available";
    }
    // All-or-nothing: reserve every line, then authorise the whole amount once.
    List<OrderLine> orderLines = new ArrayList<>();
    for (SkuQty l : lines) {
      StockItem it = inventory.get(l.sku);
      it.reserve(l.qty);
      orderLines.add(new OrderLine(it, l.qty));
    }
    long total = 0;
    for (OrderLine l : orderLines) total += l.ordered * l.item.price;
    orders.put(id, new Order(id, orderLines, new PaymentRecord(total), premium ? premiumReturns : premiumReturns));
    return id + " placed: " + list(lines) + "; " + total + " authorised";
  }

  public String ship(String id, List<SkuQty> lines) {
    Order o = order(id);
    for (SkuQty r : lines) {
      positive(r.qty, r.whole);
      OrderLine l = o.line(r.sku);
      if (l.open() < r.qty) return "refused: " + id + " has only " + l.open() + " " + r.sku + " left to ship";
    }
    long amount = 0;
    List<ShippedLine> shipped = new ArrayList<>();
    for (SkuQty r : lines) {
      OrderLine l = o.line(r.sku);
      l.shipped += r.qty;
      l.item.dispatch(r.qty);
      amount += r.qty * l.item.price;
      shipped.add(new ShippedLine(l, r.qty));
    }
    // Capture only what actually ships: the customer pays for goods on their way.
    o.payment.capture(amount);
    Shipment s = new Shipment("S" + (shipments.size() + 1), o, shipped);
    shipments.put(s.id, s);
    o.shipments.add(s);
    return s.id + " for " + id + ": " + list(lines) + "; captured " + amount + " | " + id + " " + o.status();
  }

  public String deliver(String shipmentId, long day) {
    Shipment s = shipments.get(shipmentId);
    if (s == null) throw new IllegalArgumentException("Unknown shipment " + shipmentId);
    if (s.deliveredDay != null) return "refused: " + shipmentId + " already delivered";
    s.deliveredDay = day;
    for (ShippedLine x : s.lines) x.line.delivered += x.qty;
    return shipmentId + " delivered | " + s.order.id + " " + s.order.status();
  }

  public String cancel(String id, String sku) {
    Order o = order(id);
    List<OrderLine> candidates = new ArrayList<>();
    if (sku == null) candidates.addAll(o.lines);
    else candidates.add(o.line(sku));
    List<OrderLine> targets = new ArrayList<>();
    for (OrderLine l : candidates) if (l.open() > 0) targets.add(l);
    if (targets.isEmpty()) return "refused: " + id + " has nothing left to cancel";
    long released = 0;
    List<SkuQty> done = new ArrayList<>();
    for (OrderLine l : targets) {
      long q = l.open();
      l.cancelled += q;
      l.item.unreserve(q);
      released += q * l.item.price;
      done.add(new SkuQty(l.item.sku, q, true));
    }
    o.payment.release(released);
    return id + " cancelled " + list(done) + "; " + released + " of authorisation released | " + id + " " + o.status();
  }

  public String returnItems(String id, String sku, long qty, boolean whole, long day) {
    positive(qty, whole);
    Order o = order(id);
    OrderLine l = o.line(sku);
    if (l.delivered == 0) return "refused: " + sku + " on " + id + " is not delivered yet";
    if (l.delivered - l.returned < qty) return "refused: only " + (l.delivered - l.returned) + " " + sku + " returnable on " + id;
    long last = Long.MIN_VALUE;
    for (Shipment s : o.shipments) if (s.deliveredDay != null && s.carries(l)) last = Math.max(last, s.deliveredDay);
    long closes = o.returns.closesOn(last);
    if (day > closes) return "refused: return window for " + id + " closed on day " + closes;
    l.returned += qty;
    l.item.restock(qty);
    o.payment.refund(qty * l.item.price);
    return id + " returned " + qty + " " + sku + "; refunded " + (qty * l.item.price) + "; " + sku + " stock " + l.item.onHand();
  }

  public String status(String id) {
    Order o = order(id);
    List<String> parts = new ArrayList<>();
    for (OrderLine l : o.lines) parts.add(l.item.sku + " " + l.ordered + "/" + l.shipped + "/" + l.cancelled + "/" + l.returned);
    PaymentRecord p = o.payment;
    return id + " " + o.status() + " — " + String.join(", ", parts) + " (ordered/shipped/cancelled/returned); authorised " + p.authorised + ", captured " + p.captured + ", released " + p.released + ", refunded " + p.refunded;
  }

  private Order order(String id) {
    Order o = orders.get(id);
    if (o == null) throw new IllegalArgumentException("Unknown order " + id);
    return o;
  }
}
