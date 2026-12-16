import java.util.ArrayList;
import java.util.List;

public class SingleWarehouse implements AllocationStrategy {
  public String label() {
    return "single warehouse";
  }

  public List<Allocation> allocate(String sku, long qty, List<Warehouse> warehouses) {
    for (Warehouse w : AllocationStrategy.byMostFree(sku, warehouses)) {
      if (w.free(sku) >= qty) {
        List<Allocation> out = new ArrayList<>();
        out.add(new Allocation(w, qty));
        return out;
      }
    }
    return null;
  }
}
