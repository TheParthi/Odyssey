import java.util.LinkedHashMap;
import java.util.Map;

public class Warehouse {
  final String name;
  private final Map<String, Long> onHand = new LinkedHashMap<>();
  private final Map<String, Long> reserved = new LinkedHashMap<>();

  Warehouse(String name) {
    this.name = name;
  }

  long held(String sku) {
    Long v = onHand.get(sku);
    return v == null ? 0 : v;
  }

  long reservedOf(String sku) {
    Long v = reserved.get(sku);
    return v == null ? 0 : v;
  }

  long free(String sku) {
    return held(sku) - reservedOf(sku);
  }

  void add(String sku, long qty) {
    onHand.put(sku, held(sku) + qty);
  }

  void remove(String sku, long qty) {
    onHand.put(sku, held(sku) - qty);
  }

  void reserve(String sku, long qty) {
    reserved.put(sku, reservedOf(sku) + qty);
  }

  void unreserve(String sku, long qty) {
    reserved.put(sku, reservedOf(sku) - qty);
  }
}
