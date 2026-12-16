/** Observer: told the available quantity after every stock change; returns a note or null. */
public interface StockListener {
  String onChange(Product product, long available);
}
