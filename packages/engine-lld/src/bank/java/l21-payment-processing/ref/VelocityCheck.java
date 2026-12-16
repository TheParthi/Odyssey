import java.util.function.ToLongFunction;

public class VelocityCheck extends PaymentCheck {
  private final ToLongFunction<String> attempts;

  VelocityCheck(ToLongFunction<String> attempts) {
    this.attempts = attempts;
  }

  protected String reason(PaymentRequest req) {
    return attempts.applyAsLong(req.customer) >= 3 ? req.customer + " reached 3 payment attempts" : null;
  }
}
