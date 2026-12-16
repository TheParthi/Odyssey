public class CustomerNotifier implements OrderListener {
  public String onStatus(Order order) {
    return order.status == Order.Status.PLACED ? null : order.user + " notified";
  }
}
