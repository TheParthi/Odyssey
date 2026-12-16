/** A discount rule: coupons are interchangeable. */
public interface Coupon {
  long discount(long subtotal);
}
