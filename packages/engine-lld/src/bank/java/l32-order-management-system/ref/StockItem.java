public class StockItem {
  private long reserved = 0;
  private long onHand;
  final String sku;
  final long price;

  StockItem(String sku, long onHand, long price) {
    this.sku = sku;
    this.onHand = onHand;
    this.price = price;
  }

  public long onHand() {
    return onHand;
  }

  public long available() {
    return onHand - reserved;
  }

  /** Holds units for an order until they ship or are cancelled. */
  public void reserve(long qty) {
    reserved += qty;
  }

  public void unreserve(long qty) {
    reserved -= qty;
  }

  /** Reserved units leave the warehouse. */
  public void dispatch(long qty) {
    reserved -= qty;
    onHand -= qty;
  }

  public void restock(long qty) {
    onHand += qty;
  }
}
