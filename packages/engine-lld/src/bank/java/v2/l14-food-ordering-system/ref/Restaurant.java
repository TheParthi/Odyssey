import java.util.Map;

public class Restaurant {
  final String id;
  final long capacity;
  final Map<String, Long> menu;
  long load = 0;

  Restaurant(String id, long capacity, Map<String, Long> menu) {
    this.id = id;
    this.capacity = capacity;
    this.menu = menu;
  }

  boolean canServe(Map<String, Long> items) {
    if (load >= capacity) return false;
    for (String i : items.keySet()) if (!menu.containsKey(i)) return false;
    return true;
  }

  long quote(Map<String, Long> items) {
    long sum = 0;
    for (Map.Entry<String, Long> e : items.entrySet()) {
      Long price = menu.get(e.getKey());
      sum += (price == null ? 0 : price) * e.getValue();
    }
    return sum;
  }
}
