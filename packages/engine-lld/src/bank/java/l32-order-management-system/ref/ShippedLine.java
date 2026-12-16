/** One order line and how many of its units a shipment carries. */
public class ShippedLine {
  final OrderLine line;
  final long qty;

  ShippedLine(OrderLine line, long qty) {
    this.line = line;
    this.qty = qty;
  }
}
