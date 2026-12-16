import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Inventory {
  private final Map<String, Product> products = new LinkedHashMap<>();
  private final List<Warehouse> warehouses = new ArrayList<>();
  private final Map<String, Reservation> reservations = new LinkedHashMap<>();
  private final List<StockListener> listeners = new ArrayList<>();
  private AllocationStrategy strategy = new MostStockFirst();

  private final ReorderListener reorders = new ReorderListener();

  Inventory() {
    listeners.add(new LowStockAlert());
    listeners.add(reorders);
  }

  String reorder(String sku, double qtyD) {
    Product p = product(sku);
    long qty = positive(qtyD);
    reorders.setReorder(sku, qty);
    return "reorder " + p.name + ": " + qty + " when below " + p.threshold;
  }

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  static long positive(double qty) {
    if (!isInteger(qty) || qty < 1) throw new IllegalArgumentException("Quantity must be a positive whole number");
    return (long) qty;
  }

  public String addProduct(String sku, String name, double thresholdD) {
    if (products.containsKey(sku)) throw new IllegalArgumentException("Duplicate SKU " + sku);
    if (!isInteger(thresholdD) || thresholdD < 0) throw new IllegalArgumentException("Threshold must be a whole number of at least 0");
    long threshold = (long) thresholdD;
    products.put(sku, new Product(sku, name, threshold));
    return name + " (" + sku + "): alert below " + threshold;
  }

  public String receive(String warehouse, String sku, double qtyD) {
    Product p = product(sku);
    Warehouse w = warehouse(warehouse, true);
    long qty = positive(qtyD);
    w.add(sku, qty);
    return notify(p, w.name + " +" + qty + " " + p.name + " (" + w.name + " has " + w.held(sku) + ")");
  }

  public String reserve(String order, String sku, double qtyD) {
    Product p = product(sku);
    long qty = positive(qtyD);
    if (reservations.containsKey(order)) return "refused: order " + order + " already exists";
    if (available(sku) < qty) return "refused: only " + available(sku) + " " + p.name + " available";
    List<Allocation> lines = strategy.allocate(sku, qty, warehouses);
    if (lines == null) return "refused: no single warehouse has " + qty + " " + p.name;
    for (Allocation a : lines) a.warehouse.reserve(sku, a.qty);
    reservations.put(order, new Reservation(order, p, lines));
    List<String> where = new ArrayList<>();
    for (Allocation a : lines) where.add(a.warehouse.name + " " + a.qty);
    return notify(p, order + " reserved " + qty + " " + p.name + " (" + String.join(", ", where) + ")");
  }

  /** Swaps the allocation strategy; returns its label. */
  String useStrategy(AllocationStrategy next) {
    strategy = next;
    return next.label();
  }

  public String release(String order) {
    Reservation r = reservation(order);
    if (r.state != Reservation.State.HELD) return "refused: " + order + " is already " + r.state;
    for (Allocation a : r.lines) a.warehouse.unreserve(r.product.sku, a.qty);
    r.state = Reservation.State.RELEASED;
    return notify(r.product, order + " released " + r.total() + " " + r.product.name);
  }

  public String ship(String order) {
    Reservation r = reservation(order);
    if (r.state != Reservation.State.HELD) return "refused: " + order + " is already " + r.state;
    // Shipping turns a reservation into a removal: both counts fall, availability does not change.
    for (Allocation a : r.lines) {
      a.warehouse.unreserve(r.product.sku, a.qty);
      a.warehouse.remove(r.product.sku, a.qty);
    }
    r.state = Reservation.State.SHIPPED;
    return notify(r.product, order + " shipped " + r.total() + " " + r.product.name);
  }

  public String transfer(String from, String to, String sku, double qtyD) {
    Product p = product(sku);
    long qty = positive(qtyD);
    if (from.equals(to)) throw new IllegalArgumentException("Transfer needs two different warehouses");
    Warehouse src = warehouse(from, false);
    if (src.free(sku) < qty) return "refused: " + from + " has only " + src.free(sku) + " free " + p.name;
    Warehouse dst = warehouse(to, true);
    src.remove(sku, qty);
    dst.add(sku, qty);
    return notify(p, "moved " + qty + " " + p.name + " " + from + " → " + to);
  }

  public String stock(String sku) {
    Product p = product(sku);
    List<String> parts = new ArrayList<>();
    for (Warehouse w : warehouses) {
      if (w.held(sku) > 0 || w.reservedOf(sku) > 0) parts.add(w.name + " " + w.held(sku) + " (" + w.reservedOf(sku) + " reserved)");
    }
    return p.name + ": " + (parts.isEmpty() ? "none held" : String.join(", ", parts)) + "; available " + available(sku);
  }

  long available(String sku) {
    long s = 0;
    for (Warehouse w : warehouses) s += w.free(sku);
    return s;
  }

  private String notify(Product p, String message) {
    List<String> all = new ArrayList<>();
    all.add(message);
    for (StockListener l : listeners) {
      String n = l.onChange(p, available(p.sku));
      if (n != null) all.add(n);
    }
    return String.join(" | ", all);
  }

  private Product product(String sku) {
    Product p = products.get(sku);
    if (p == null) throw new IllegalArgumentException("Unknown SKU " + sku);
    return p;
  }

  private Warehouse warehouse(String name, boolean create) {
    for (Warehouse x : warehouses) if (x.name.equals(name)) return x;
    if (!create) throw new IllegalArgumentException("Unknown warehouse " + name);
    Warehouse w = new Warehouse(name);
    warehouses.add(w);
    return w;
  }

  private Reservation reservation(String order) {
    Reservation r = reservations.get(order);
    if (r == null) throw new IllegalArgumentException("Unknown order " + order);
    return r;
  }
}
