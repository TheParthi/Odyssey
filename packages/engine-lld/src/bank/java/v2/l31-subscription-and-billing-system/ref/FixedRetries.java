public class FixedRetries implements DunningPolicy {
  private final long every;
  private final long max;

  FixedRetries(long every, long max) {
    this.every = every;
    this.max = max;
  }

  public long nextRetry(long day) {
    return day + every;
  }

  public boolean exhausted(long failures) {
    return failures >= max;
  }
}
