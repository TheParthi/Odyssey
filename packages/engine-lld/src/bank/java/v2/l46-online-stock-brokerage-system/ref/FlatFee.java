public class FlatFee implements FeePolicy {
  private final long amount;

  FlatFee(long amount) {
    this.amount = amount;
  }

  // Never more than the trade brings in, so the seller's cash cannot go below what it was.
  public long charge(long proceeds) {
    return Math.min(amount, proceeds);
  }
}
