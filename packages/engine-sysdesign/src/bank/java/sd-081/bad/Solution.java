// Planted bug: roundsToAll counts the starting state as a round (off by one).
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** sd-081 Gossip spread: each round every informed node tells node (i + 2^r mod n) mod n. */
public final class Solution {
  public static Object solve(Object input) {
    Map<String, Object> in = Json.map(input);
    Object nRaw = in.get("n");
    if (!isWhole(nRaw) || Json.num(nRaw) < 1) throw new IllegalArgumentException("n must be a whole number ≥ 1");
    double n = Json.num(nRaw);
    Set<Double> down = new HashSet<>();
    for (Object d : Json.list(in.get("down"))) down.add(Json.num(d));
    Object startRaw = in.get("start");
    if (!isWhole(startRaw) || Json.num(startRaw) < 0 || Json.num(startRaw) >= n || down.contains(Json.num(startRaw))) throw new IllegalArgumentException("start must be a live node in 0 … n − 1");
    double start = Json.num(startRaw);
    double maxRounds = Json.num(in.get("maxRounds"));
    int downInRange = 0;
    for (double d : down) if (d >= 0 && d < n) downInRange++;
    double live = n - downInRange;
    Set<Double> informed = new LinkedHashSet<>();
    informed.add(start);
    List<Object> informedPerRound = new ArrayList<>();
    informedPerRound.add(1L);
    for (int r = 0; r < maxRounds && informed.size() < live; r++) {
      double offset = Math.pow(2, r) % n;
      for (double i : new ArrayList<>(informed)) {
        double peer = (i + offset) % n;
        if (!down.contains(peer)) informed.add(peer);
      }
      informedPerRound.add((long) informed.size());
    }
    Map<String, Object> out = new LinkedHashMap<>();
    out.put("roundsToAll", informed.size() == live ? Long.valueOf(informedPerRound.size()) : null);
    out.put("informedPerRound", informedPerRound);
    return out;
  }

  private static boolean isWhole(Object v) {
    if (v instanceof Long) return true;
    if (!(v instanceof Double)) return false;
    double d = (Double) v;
    return !Double.isInfinite(d) && d == Math.rint(d);
  }
}
