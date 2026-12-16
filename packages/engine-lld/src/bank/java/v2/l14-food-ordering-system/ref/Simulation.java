import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    List<OrderListener> listeners = new ArrayList<>();
    listeners.add(new KitchenLoad());
    listeners.add(new CustomerNotifier());
    OrderService svc = new OrderService(new CheapestSelector(), listeners);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "restaurant": {
          Map<String, Long> menu = new LinkedHashMap<>();
          for (Map.Entry<String, Object> e : object(o, "menu").entrySet()) {
            Object v = e.getValue();
            if (v instanceof Long) menu.put(e.getKey(), (Long) v);
            else if (v instanceof Double) menu.put(e.getKey(), (long) (double) (Double) v);
            else throw new IllegalArgumentException("Price of " + e.getKey() + " is not a number");
          }
          svc.addRestaurant(new Restaurant(o.str("id"), o.num("capacity"), menu));
          out.add("restaurant " + o.str("id"));
          break;
        }
        case "order":
          out.add(svc.place(o.str("user"), object(o, "items")));
          break;
        case "advance":
          out.add(svc.advance(o.str("order")));
          break;
        case "reject":
          out.add(svc.reject(o.str("order")));
          break;
        case "cancel":
          out.add(svc.cancel(o.str("order")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }

  @SuppressWarnings("unchecked")
  private static Map<String, Object> object(Op o, String key) {
    Object v = o.raw(key);
    if (!(v instanceof Map)) throw new IllegalArgumentException("Field " + key + " must be an object");
    return (Map<String, Object>) v;
  }
}
