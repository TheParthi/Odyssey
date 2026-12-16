// Planted bug: a successful get does not tell the policy, so a recently read key is still evicted first.
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Cache {
  static final long NEVER = -1;

  private final long capacity;
  private final EvictionPolicy policy;
  private final Map<String, Entry> entries = new LinkedHashMap<>();
  private long hits = 0;
  private long misses = 0;
  private long evictions = 0;
  private long clock = 0;

  Cache(long capacity, boolean capacityWhole, EvictionPolicy policy) {
    this.capacity = capacity;
    this.policy = policy;
    if (!capacityWhole || capacity < 1) throw new IllegalArgumentException("Capacity must be at least 1");
  }

  String get(String key, long at, boolean atWhole) {
    advance(at, atWhole);
    Entry e = entries.get(key);
    if (e == null) {
      misses += 1;
      return "get " + key + " → miss";
    }
    // Expiry is lazy: an entry is removed when someone reads it after its time.
    if (e.expired(at)) {
      drop(key);
      misses += 1;
      return "get " + key + " → miss (expired)";
    }
    hits += 1;
    return "get " + key + " → " + e.value;
  }

  /** hasTtl false means no time-to-live. */
  String put(String key, String value, long at, boolean atWhole, boolean hasTtl, long ttl, boolean ttlWhole) {
    advance(at, atWhole);
    if (hasTtl && (!ttlWhole || ttl < 1)) throw new IllegalArgumentException("TTL must be a positive whole number");
    long expiresAt = hasTtl ? at + ttl : NEVER;
    Entry existing = entries.get(key);
    if (existing != null) {
      existing.value = value;
      existing.expiresAt = expiresAt;
      policy.accessed(key);
      return "put " + key + "=" + value + " (updated)";
    }
    String note = "";
    if (entries.size() >= capacity) {
      String victim = policy.victim();
      if (victim != null) {
        drop(victim);
        evictions += 1;
        note = " (evicted " + victim + ")";
      }
    }
    entries.put(key, new Entry(value, expiresAt));
    policy.inserted(key);
    return "put " + key + "=" + value + note;
  }

  String stats() {
    List<String> keys = policy.order();
    return "hits " + hits + ", misses " + misses + ", evictions " + evictions + ", size " + keys.size() + (keys.size() > 0 ? ": " + String.join(", ", keys) : "");
  }

  void drop(String key) {
    entries.remove(key);
    policy.removed(key);
  }

  void advance(long at, boolean atWhole) {
    if (!atWhole || at < clock) throw new IllegalArgumentException("Time must not go backwards");
    clock = at;
  }
}
