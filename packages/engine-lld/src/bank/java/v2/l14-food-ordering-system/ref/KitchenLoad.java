public class KitchenLoad implements OrderListener {
  public String onStatus(Order order) {
    if (order.status == Order.Status.PLACED) order.restaurant.load += 1;
    if (order.status == Order.Status.READY || order.status == Order.Status.CANCELLED || order.status == Order.Status.REJECTED) order.restaurant.load -= 1;
    return null;
  }
}
