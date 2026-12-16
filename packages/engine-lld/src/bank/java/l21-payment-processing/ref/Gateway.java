/** A payment gateway: charge returns null on success, or the decline reason. */
public interface Gateway {
  String charge(String customer, long amount);

  void refund(String customer, long amount);
}
