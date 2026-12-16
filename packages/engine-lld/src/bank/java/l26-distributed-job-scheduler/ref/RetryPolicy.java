/** How long to wait before retry number n (n = attempts so far). */
public interface RetryPolicy {
  long delay(long attempts);
}
