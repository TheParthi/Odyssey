public class Decision {
  final boolean allowed;
  final long remaining;
  final long retryInMs;

  Decision(boolean allowed, long remaining, long retryInMs) {
    this.allowed = allowed;
    this.remaining = remaining;
    this.retryInMs = retryInMs;
  }

  @Override
  public String toString() {
    return allowed ? "allowed (remaining " + remaining + ")" : "rejected (retry in " + retryInMs + " ms)";
  }
}
