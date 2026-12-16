public interface OrderListener {
  /** A note to show with the status change, or null. */
  String onStatus(Order order);
}
