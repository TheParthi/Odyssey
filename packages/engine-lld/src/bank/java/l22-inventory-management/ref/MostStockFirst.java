import java.util.ArrayList;
import java.util.List;

public class MostStockFirst implements AllocationStrategy {
  public String label() {
    return "most stock first (may split)";
  }

  public List<Allocation> allocate(String sku, long qty, List<Warehouse> warehouses) {
    List<Allocation> out = new ArrayList<>();
    long left = qty;
    for (Warehouse w : AllocationStrategy.byMostFree(sku, warehouses)) {
      if (left == 0) break;
      long take = Math.min(left, w.free(sku));
      out.add(new Allocation(w, take));
      left -= take;
    }
    return left == 0 ? out : null;
  }
}
