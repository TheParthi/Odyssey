import java.util.HashSet;
import java.util.Set;

/** Refuses payments from flagged customers. */
public class BlocklistCheck extends PaymentCheck {
  private final Set<String> flagged = new HashSet<>();

  void flag(String customer) {
    flagged.add(customer);
  }

  protected String reason(PaymentRequest req) {
    return flagged.contains(req.customer) ? req.customer + " is blocked" : null;
  }
}
