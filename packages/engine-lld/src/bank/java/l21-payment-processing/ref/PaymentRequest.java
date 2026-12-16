public class PaymentRequest {
  final String customer;
  final long amount;

  PaymentRequest(String customer, long amount) {
    this.customer = customer;
    this.amount = amount;
  }
}
