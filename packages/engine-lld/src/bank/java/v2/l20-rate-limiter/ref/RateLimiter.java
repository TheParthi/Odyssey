import java.util.LinkedHashMap;
import java.util.Map;

public class RateLimiter {
  private static final class Entry {
    final LimiterAlgorithm limiter;
    long last;

    Entry(LimiterAlgorithm limiter, long last) {
      this.limiter = limiter;
      this.last = last;
    }
  }

  private final LimiterFactory factory;
  private final Map<String, Entry> perClient = new LinkedHashMap<>();

  RateLimiter(LimiterFactory factory) {
    this.factory = factory;
  }

  public String plan(String client, double limit) {
    if (perClient.containsKey(client)) throw new IllegalArgumentException("Plan must be set before " + client + "'s first request");
    factory.setPlan(client, limit);
    return client + ": " + (long) limit + " per " + factory.windowMs() + " ms";
  }

  public String request(String client, long at) {
    Entry entry = perClient.get(client);
    if (entry == null) {
      entry = new Entry(factory.create(client), at);
      perClient.put(client, entry);
    }
    if (at < entry.last) throw new IllegalArgumentException("Time went backwards for " + client);
    entry.last = at;
    return client + "@" + at + ": " + entry.limiter.tryAcquire(at).toString();
  }
}
