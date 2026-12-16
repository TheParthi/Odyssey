public class LimiterFactory {
  /** The algorithms on offer; each prints as its config name. */
  enum Algorithm {
    FIXED("fixed"), SLIDING("sliding"), BUCKET("bucket");

    private final String label;

    Algorithm(String label) {
      this.label = label;
    }

    static Algorithm parse(String name) {
      for (Algorithm a : values()) if (a.label.equals(name)) return a;
      throw new IllegalArgumentException("Unknown algorithm " + name);
    }

    @Override
    public String toString() {
      return label;
    }
  }

  private final Algorithm algorithm;
  private final long limit;
  private final long windowMs;

  private static boolean isInteger(double x) {
    return !Double.isInfinite(x) && x == Math.floor(x);
  }

  LimiterFactory(String algorithmName, double limit, double windowMs) {
    Algorithm algorithm = Algorithm.parse(algorithmName);
    if (!isInteger(limit) || limit < 1 || !isInteger(windowMs) || windowMs < 1) throw new IllegalArgumentException("Limit and window must be positive whole numbers");
    this.algorithm = algorithm;
    this.limit = (long) limit;
    this.windowMs = (long) windowMs;
  }

  LimiterAlgorithm create() {
    if (algorithm == Algorithm.FIXED) return new FixedWindow(limit, windowMs);
    if (algorithm == Algorithm.SLIDING) return new SlidingLog(limit, windowMs);
    return new TokenBucket(limit, windowMs);
  }

  String describe() {
    return algorithm + ": " + limit + " per " + windowMs + " ms";
  }
}
