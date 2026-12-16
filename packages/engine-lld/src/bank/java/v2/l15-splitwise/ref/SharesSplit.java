import java.util.List;

/** Split by weights, e.g. 2:1:1: each person pays their weight over the total weight. */
public class SharesSplit implements SplitStrategy {
  public List<Long> shares(long amount, int count, List<Long> input) {
    if (input.size() != count) throw new IllegalArgumentException("Give one share weight per participant");
    long total = 0;
    for (long w : input) {
      if (w < 1) throw new IllegalArgumentException("Share weights must be whole numbers of at least 1");
      total += w;
    }
    return Spread.spread(amount, input, total);
  }
}
