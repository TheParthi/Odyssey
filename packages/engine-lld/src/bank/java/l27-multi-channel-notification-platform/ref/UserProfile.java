import java.util.List;
import java.util.Set;

public class UserProfile {
  static final long DAY = 1440;

  final String id;
  final List<String> channels;
  final long[] quiet;
  final Set<String> optOut;

  UserProfile(String id, List<String> channels, long[] quiet, Set<String> optOut) {
    this.id = id;
    this.channels = channels;
    this.quiet = quiet;
    this.optOut = optOut;
  }

  /** Quiet hours may wrap midnight, e.g. 22 -> 7. */
  public boolean isQuiet(long at) {
    if (quiet == null) return false;
    long m = at % DAY;
    long from = quiet[0] * 60;
    long to = quiet[1] * 60;
    return from > to ? m >= from || m < to : m >= from && m < to;
  }

  public long quietEnds(long at) {
    long end = Math.floorDiv(at, DAY) * DAY + (quiet == null ? 0 : quiet[1]) * 60;
    return end > at ? end : end + DAY;
  }
}
