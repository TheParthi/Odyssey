import java.util.List;

public class PercentSplit implements SplitStrategy {
  public List<Long> shares(long amount, int count, List<Long> input) {
    if (input.size() != count) throw new IllegalArgumentException("Give one percentage per participant");
    long sum = 0;
    for (long x : input) sum += x;
    if (sum != 100) throw new IllegalArgumentException("Percentages must add up to 100");
    return Spread.spread(amount, input, 100);
  }
}
