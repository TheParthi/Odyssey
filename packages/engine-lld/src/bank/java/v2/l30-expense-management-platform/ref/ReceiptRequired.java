public class ReceiptRequired implements PolicyRule {
  private final long from;

  ReceiptRequired(long from) {
    this.from = from;
  }

  public String violation(LineItem item) {
    return item.lacksReceipt(from) ? item.category + " " + item.amount + " needs a receipt" : null;
  }
}
