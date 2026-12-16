public class OrderLine {
  long shipped = 0;
  long cancelled = 0;
  long delivered = 0;
  long returned = 0;
  final StockItem item;
  final long ordered;

  OrderLine(StockItem item, long ordered) {
    this.item = item;
    this.ordered = ordered;
  }

  /** Units still waiting to ship. */
  public long open() {
    return ordered - cancelled - shipped;
  }
}
