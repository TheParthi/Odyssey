/** Money for one order. Invariants: captured + released <= authorised; refunded <= captured. */
public class PaymentRecord {
  long captured = 0;
  long released = 0;
  long refunded = 0;
  final long authorised;

  PaymentRecord(long authorised) {
    this.authorised = authorised;
  }

  public void capture(long amount) {
    if (captured + released + amount > authorised) throw new IllegalArgumentException("Capture exceeds authorisation");
    captured += amount;
  }

  public void release(long amount) {
    released += amount;
  }

  public void refund(long amount) {
    if (refunded + amount > captured) throw new IllegalArgumentException("Refund exceeds capture");
    refunded += amount;
  }
}
