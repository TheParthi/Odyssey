import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class PlayCounter {
  private static final long COUNTED_AFTER_SECS = 30;

  private final Map<Track, Long> counts = new HashMap<>();

  private long count(Track t) {
    Long v = counts.get(t);
    return v == null ? 0 : v;
  }

  /** listened is null when the track played to its end. */
  boolean record(Track track, Long listened) {
    if (listened != null && listened < COUNTED_AFTER_SECS) return false;
    counts.put(track, count(track) + 1);
    return true;
  }

  String report(List<Track> catalogue) {
    List<String> parts = new ArrayList<>();
    for (Track x : catalogue) parts.add(x.id + " " + count(x));
    return "plays: " + String.join(", ", parts);
  }
}
