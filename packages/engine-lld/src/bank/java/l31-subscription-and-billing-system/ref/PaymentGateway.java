public interface PaymentGateway {
  boolean charge(String customer, long amount);
}
