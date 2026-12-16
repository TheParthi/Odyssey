/** Chain of Responsibility: each check may refuse; otherwise it passes the request on. */
public abstract class PaymentCheck {
  private PaymentCheck next = null;

  PaymentCheck then(PaymentCheck next) {
    this.next = next;
    return next;
  }

  protected abstract String reason(PaymentRequest req);

  String check(PaymentRequest req) {
    String r = reason(req);
    if (r != null) return r;
    return next == null ? null : next.check(req);
  }
}
