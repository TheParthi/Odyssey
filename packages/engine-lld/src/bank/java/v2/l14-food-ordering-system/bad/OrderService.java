// Planted bug: the retry does not exclude the restaurant that rejected, so the order can go straight back to it.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class OrderService {
  private final RestaurantSelector selector;
  private final List<OrderListener> listeners;
  private final List<Restaurant> restaurants = new ArrayList<>();
  private final Map<String, Order> orders = new LinkedHashMap<>();
  private long seq = 1;

  OrderService(RestaurantSelector selector, List<OrderListener> listeners) {
    this.selector = selector;
    this.listeners = listeners;
  }

  void addRestaurant(Restaurant r) {
    restaurants.add(r);
  }

  String place(String user, Map<String, Object> raw) {
    return place(user, raw, new ArrayList<>());
  }

  private String place(String user, Map<String, Object> raw, List<Restaurant> excluded) {
    if (raw.isEmpty()) throw new IllegalArgumentException("Order is empty");
    Map<String, Long> items = new LinkedHashMap<>();
    for (Map.Entry<String, Object> e : raw.entrySet()) {
      Object q = e.getValue();
      if (!(q instanceof Long) || (Long) q < 1) throw new IllegalArgumentException("Quantity must be a whole number of at least 1");
      items.put(e.getKey(), (Long) q);
    }
    List<Restaurant> open = new ArrayList<>();
    for (Restaurant x : restaurants) if (!excluded.contains(x)) open.add(x);
    Restaurant r = selector.select(open, items);
    if (r == null) return "refused: no restaurant can take this order";
    Order order = new Order("O" + seq++, user, r, r.quote(items));
    order.raw = raw;
    order.excluded = excluded;
    orders.put(order.id, order);
    publish(order);
    return order.id + " → " + r.id + ", total " + order.total;
  }

  String advance(String id) {
    Order order = get(id);
    Order.Status next = order.status.next();
    if (next == null) return "refused: " + id + " already " + order.status;
    order.status = next;
    return publish(order);
  }

  String cancel(String id) {
    Order order = get(id);
    if (order.status != Order.Status.PLACED && order.status != Order.Status.ACCEPTED) return "refused: " + id + " is " + order.status;
    order.status = Order.Status.CANCELLED;
    return publish(order);
  }

  String reject(String id) {
    Order order = get(id);
    if (order.status != Order.Status.PLACED) return "refused: " + id + " is " + order.status;
    order.status = Order.Status.REJECTED;
    String line = publish(order);
    List<Restaurant> excluded = new ArrayList<>(order.excluded);
    String retry = place(order.user, order.raw, excluded);
    return line + "; " + retry;
  }

  private String publish(Order order) {
    List<String> notes = new ArrayList<>();
    for (OrderListener l : listeners) {
      String n = l.onStatus(order);
      if (n != null) notes.add(n);
    }
    return order.id + " " + order.status + (notes.isEmpty() ? "" : " (" + String.join(", ", notes) + ")");
  }

  private Order get(String id) {
    Order o = orders.get(id);
    if (o == null) throw new IllegalArgumentException("Unknown order " + id);
    return o;
  }
}
