import java.util.ArrayList;
import java.util.List;

/** Decides which warehouses supply a reservation; null when it cannot be met. */
public interface AllocationStrategy {
  String label();

  List<Allocation> allocate(String sku, long qty, List<Warehouse> warehouses);

  static List<Warehouse> byMostFree(String sku, List<Warehouse> ws) {
    List<Warehouse> out = new ArrayList<>();
    for (Warehouse w : ws) if (w.free(sku) > 0) out.add(w);
    out.sort((a, b) -> a.free(sku) != b.free(sku) ? Long.compare(b.free(sku), a.free(sku)) : a.name.compareTo(b.name));
    return out;
  }
}
