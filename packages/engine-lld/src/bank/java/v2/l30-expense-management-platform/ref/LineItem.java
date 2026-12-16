public class LineItem {
  final String category;
  final long amount;
  final boolean receipt;
  final long day;

  LineItem(String category, long amount, boolean receipt, long day) {
    this.category = category;
    this.amount = amount;
    this.receipt = receipt;
    this.day = day;
  }

  public boolean lacksReceipt(long from) {
    return !receipt && amount >= from;
  }
}
