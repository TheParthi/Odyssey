public class CardGateway implements Gateway {
  public String charge(String customer, long amount) {
    return amount > 50000 ? "card declined: over limit 50000" : null;
  }

  public void refund(String customer, long amount) {
    // The card network credits the card; nothing to track here.
  }
}
