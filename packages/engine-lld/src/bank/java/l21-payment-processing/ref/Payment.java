public class Payment {
  final String id;
  final String customer;
  final long amount;
  final String method;
  final String failure;
  long refunded = 0;
  Status status;

  /** Where a payment is in its life; prints as its label. */
  enum Status {
    CAPTURED("captured"), FAILED("failed"), PARTIALLY_REFUNDED("partially refunded"), REFUNDED("refunded");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  Payment(String id, String customer, long amount, String method, String failure) {
    this.id = id;
    this.customer = customer;
    this.amount = amount;
    this.method = method;
    this.failure = failure;
    this.status = failure == null ? Status.CAPTURED : Status.FAILED;
  }

  long refundable() {
    return status == Status.FAILED ? 0 : amount - refunded;
  }

  String describe() {
    return failure == null ? "captured " + amount + " via " + method : "failed (" + failure + ")";
  }
}
