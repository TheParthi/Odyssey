// Planted bug: the blocklist check is placed after the cap check, so a flagged customer's oversized payment is refused for the wrong reason.
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class PaymentProcessor {
  private final GatewayRegistry gateways;
  private final List<Payment> payments = new ArrayList<>();
  private final Map<String, KeyRecord> keys = new LinkedHashMap<>();
  private final BlocklistCheck blocklist = new BlocklistCheck();
  private final PaymentCheck checks = new CapCheck();

  PaymentProcessor(GatewayRegistry gateways) {
    this.gateways = gateways;
    checks.then(blocklist).then(new VelocityCheck(this::attempts));
  }

  String flag(Object customer) {
    if (!(customer instanceof String) || ((String) customer).isEmpty()) throw new IllegalArgumentException("Name the customer to flag");
    blocklist.flag((String) customer);
    return customer + " flagged";
  }

  private long attempts(String customer) {
    long n = 0;
    for (Payment p : payments) if (p.customer.equals(customer)) n++;
    return n;
  }

  static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  public String pay(String key, String customer, double amountD, String method) {
    if (!isInteger(amountD) || amountD < 1) throw new IllegalArgumentException("Amount must be a positive whole number");
    long amount = (long) amountD;
    Gateway gateway = gateways.get(method);
    String fingerprint = customer + "|" + amount + "|" + method;
    KeyRecord earlier = keys.get(key);
    if (earlier != null) {
      if (!earlier.fingerprint.equals(fingerprint)) return "refused: key " + key + " was used for a different payment";
      return earlier.payment.id + ": replay — " + earlier.payment.describe();
    }
    String refusal = checks.check(new PaymentRequest(customer, amount));
    if (refusal != null) return "refused: " + refusal;
    String failure = gateways.isDown(method) ? method + " unavailable" : gateway.charge(customer, amount);
    Payment payment = new Payment("P" + (payments.size() + 1), customer, amount, method, failure);
    payments.add(payment);
    keys.put(key, new KeyRecord(fingerprint, payment));
    return payment.id + ": " + payment.describe();
  }

  public String refund(String id, double amountD) {
    if (!isInteger(amountD) || amountD < 1) throw new IllegalArgumentException("Amount must be a positive whole number");
    long amount = (long) amountD;
    Payment p = find(id);
    if (p.status == Payment.Status.FAILED) return "refused: " + id + " was not captured";
    if (amount > p.refundable()) return "refused: " + id + " has only " + p.refundable() + " refundable";
    gateways.get(p.method).refund(p.customer, amount);
    p.refunded += amount;
    long left = p.refundable();
    p.status = left == 0 ? Payment.Status.REFUNDED : Payment.Status.PARTIALLY_REFUNDED;
    return id + ": refunded " + amount + " (" + (left == 0 ? "fully refunded" : left + " left") + ")";
  }

  public String status(String id) {
    Payment p = find(id);
    if (p.failure != null) return id + ": failed — " + p.failure;
    return id + ": " + p.status + " — captured " + p.amount + ", refunded " + p.refunded;
  }

  private Payment find(String id) {
    for (Payment p : payments) if (p.id.equals(id)) return p;
    throw new IllegalArgumentException("Unknown payment " + id);
  }
}
