/** How much of the paid amount is returned on cancellation. */
public interface RefundPolicy {
  long percent(long daysBefore);
}
