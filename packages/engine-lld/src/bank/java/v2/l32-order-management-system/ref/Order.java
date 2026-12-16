import java.util.ArrayList;
import java.util.List;

public class Order {
  /** The order's status, derived from its lines. Prints the way the output names it. */
  enum Status {
    PLACED("placed"), PARTIALLY_SHIPPED("partially shipped"), SHIPPED("shipped"), PARTIALLY_DELIVERED("partially delivered"), DELIVERED("delivered"), CANCELLED("cancelled");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  final List<Shipment> shipments = new ArrayList<>();
  final String id;
  final List<OrderLine> lines;
  final PaymentRecord payment;
  /** The return policy chosen when the order was placed (premium members get a longer window). */
  final ReturnPolicy returns;

  Order(String id, List<OrderLine> lines, PaymentRecord payment, ReturnPolicy returns) {
    this.returns = returns;
    this.id = id;
    this.lines = lines;
    this.payment = payment;
  }

  public OrderLine line(String sku) {
    for (OrderLine l : lines) if (l.item.sku.equals(sku)) return l;
    throw new IllegalArgumentException(sku + " is not on " + id);
  }

  /** The status is derived from line quantities, never stored, so it cannot disagree with them. */
  public Status status() {
    long active = 0, shipped = 0, delivered = 0;
    for (OrderLine l : lines) {
      active += l.ordered - l.cancelled;
      shipped += l.shipped;
      delivered += l.delivered;
    }
    if (active == 0) return Status.CANCELLED;
    if (shipped == 0) return Status.PLACED;
    if (shipped < active) return Status.PARTIALLY_SHIPPED;
    if (delivered == shipped) return Status.DELIVERED;
    return delivered > 0 ? Status.PARTIALLY_DELIVERED : Status.SHIPPED;
  }
}
