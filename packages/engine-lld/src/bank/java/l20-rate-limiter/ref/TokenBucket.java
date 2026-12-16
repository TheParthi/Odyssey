/** Tokens are stored multiplied by windowMs so refills stay whole numbers: one token = windowMs units, refill = limit units per ms. */
public class TokenBucket implements LimiterAlgorithm {
  private final long limit;
  private final long windowMs;
  private long units;
  private Long last = null;

  TokenBucket(long limit, long windowMs) {
    this.limit = limit;
    this.windowMs = windowMs;
    this.units = limit * windowMs;
  }

  public Decision tryAcquire(long at) {
    if (last != null) units = Math.min(limit * windowMs, units + (at - last) * limit);
    last = at;
    if (units < windowMs) return new Decision(false, 0, (windowMs - units + limit - 1) / limit);
    units -= windowMs;
    return new Decision(true, units / windowMs, 0);
  }
}
