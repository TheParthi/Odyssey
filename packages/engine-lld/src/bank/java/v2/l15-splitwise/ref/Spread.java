import java.util.ArrayList;
import java.util.List;

/** Integer cents: the leftover cents go one each to the first participants. */
public final class Spread {
  private Spread() {}

  static List<Long> spread(long amount, List<Long> weights, long total) {
    List<Long> base = new ArrayList<>();
    long sum = 0;
    for (long w : weights) {
      long share = Math.floorDiv(amount * w, total);
      base.add(share);
      sum += share;
    }
    long left = amount - sum;
    for (int i = 0; left > 0 && !base.isEmpty(); i++, left--) base.set(i % base.size(), base.get(i % base.size()) + 1);
    return base;
  }
}
