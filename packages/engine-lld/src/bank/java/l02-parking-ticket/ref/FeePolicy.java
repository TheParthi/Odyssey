/** The pricing contract. */
public interface FeePolicy {
  long fee(Ticket ticket, long outAt);
  long lostFee();
}
