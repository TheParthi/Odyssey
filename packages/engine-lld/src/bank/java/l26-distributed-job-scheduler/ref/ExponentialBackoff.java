public class ExponentialBackoff implements RetryPolicy {
  private final long base;

  ExponentialBackoff(long base) {
    this.base = base;
  }

  public long delay(long attempts) {
    return base * (1L << (attempts - 1));
  }
}
