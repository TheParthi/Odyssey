public class CapCheck extends PaymentCheck {
  protected String reason(PaymentRequest req) {
    return req.amount > 100000 ? req.amount + " exceeds the 100000 single-payment cap" : null;
  }
}
