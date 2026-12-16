public class LineItem {
  final String category;
  final long amount;
  final boolean receipt;

  LineItem(String category, long amount, boolean receipt) {
    this.category = category;
    this.amount = amount;
    this.receipt = receipt;
  }

  public boolean lacksReceipt(long from) {
    return !receipt && amount >= from;
  }
}
