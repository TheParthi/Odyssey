public interface DunningPolicy {
  long nextRetry(long day);
  boolean exhausted(long failures);
}
