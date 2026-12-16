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

  public String request(String client, long at) {
    Entry entry = perClient.get(client);
    if (entry == null) {
      entry = new Entry(factory.create(), at);
      perClient.put(client, entry);
    }
    if (at < entry.last) throw new IllegalArgumentException("Time went backwards for " + client);
    entry.last = at;
    return client + "@" + at + ": " + entry.limiter.tryAcquire(at).toString();
  }
}
