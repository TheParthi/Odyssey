import java.util.List;

public class Shipment {
  Long deliveredDay = null;
  final String id;
  final Order order;
  final List<ShippedLine> lines;

  Shipment(String id, Order order, List<ShippedLine> lines) {
    this.id = id;
    this.order = order;
    this.lines = lines;
  }

  public boolean carries(OrderLine line) {
    for (ShippedLine x : lines) if (x.line == line) return true;
    return false;
  }
}
