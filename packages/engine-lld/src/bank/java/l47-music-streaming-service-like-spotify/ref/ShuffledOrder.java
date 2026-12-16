import java.util.ArrayList;
import java.util.List;

public class ShuffledOrder implements PlayOrder {
  private long seed;

  ShuffledOrder(long seed) {
    this.seed = seed;
  }

  // Fisher–Yates with a tiny seeded generator, so a given seed always gives the same order.
  public List<Track> arrange(List<Track> tracks, Track first) {
    List<Track> rest = new ArrayList<>();
    for (Track x : tracks) if (x != first) rest.add(x);
    for (int i = rest.size() - 1; i >= 1; i -= 1) {
      seed = (seed * 7 + 3) % 11;
      long j = seed % (i + 1);
      if (j < 0) throw new IllegalArgumentException("Invalid shuffle seed");
      Track t = rest.get(i);
      rest.set(i, rest.get((int) j));
      rest.set((int) j, t);
    }
    List<Track> out = new ArrayList<>();
    out.add(first);
    out.addAll(rest);
    return out;
  }
}
