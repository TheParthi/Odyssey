/** How much the seller pays out of one trade's proceeds. */
public interface FeePolicy {
  long charge(long proceeds);
}
