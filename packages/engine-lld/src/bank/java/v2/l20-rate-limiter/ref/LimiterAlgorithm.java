/** Decides one request at a time. Time is passed in, never read from a clock. */
public interface LimiterAlgorithm {
  Decision tryAcquire(long at);
}
