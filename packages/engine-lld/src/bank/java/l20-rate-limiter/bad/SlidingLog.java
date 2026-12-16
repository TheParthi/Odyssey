// Planted bug: the sliding log keeps a request that is exactly one window old, an off-by-one that rejects a request it should allow.
import java.util.ArrayDeque;

public class SlidingLog implements LimiterAlgorithm {
  private final long limit;
  private final long windowMs;
  private final ArrayDeque<Long> log = new ArrayDeque<>();

  SlidingLog(long limit, long windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  public Decision tryAcquire(long at) {
    // Keep only requests inside the last windowMs milliseconds: (at - windowMs, at].
    while (!log.isEmpty() && log.peekFirst() < at - windowMs) log.pollFirst();
    if (log.size() >= limit) return new Decision(false, 0, log.peekFirst() + windowMs - at);
    log.addLast(at);
    return new Decision(true, limit - log.size(), 0);
  }
}
