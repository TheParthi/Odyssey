public class UpiGateway implements Gateway {
  public String charge(String customer, long amount) {
    return null;
  }

  public void refund(String customer, long amount) {
    // Credited to the payer's bank account by the network.
  }
}
