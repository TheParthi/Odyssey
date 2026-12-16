/** One statement line: a transaction id and what it did to the account. */
public class Entry {
  final String txId;
  final long amount;

  Entry(String txId, long amount) {
    this.txId = txId;
    this.amount = amount;
  }
}
