public class FixedWindow implements LimiterAlgorithm {
  private final long limit;
  private final long windowMs;
  private long window = -1;
  private long count = 0;

  FixedWindow(long limit, long windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
  }

  public Decision tryAcquire(long at) {
    long current = Math.floorDiv(at, windowMs);
    if (current != window) {
      window = current;
      count = 0;
    }
    if (count >= limit) return new Decision(false, 0, (current + 1) * windowMs - at);
    count += 1;
    return new Decision(true, limit - count, 0);
  }
}
