// Planted bug: the factory forgets the client's plan for the sliding log and builds it with the default limit.
import java.util.HashMap;
import java.util.Map;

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
  /** A client's own limit (its plan); clients without one get the default. */
  private final Map<String, Long> plans = new HashMap<>();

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

  void setPlan(String client, double planLimit) {
    if (!isInteger(planLimit) || planLimit < 1) throw new IllegalArgumentException("Limit and window must be positive whole numbers");
    plans.put(client, (long) planLimit);
  }

  long windowMs() { return windowMs; }

  LimiterAlgorithm create(String client) {
    long limit = plans.containsKey(client) ? plans.get(client) : this.limit;
    if (algorithm == Algorithm.FIXED) return new FixedWindow(limit, windowMs);
    if (algorithm == Algorithm.SLIDING) return new SlidingLog(this.limit, windowMs);
    return new TokenBucket(limit, windowMs);
  }

  String describe() {
    return algorithm + ": " + limit + " per " + windowMs + " ms";
  }
}
