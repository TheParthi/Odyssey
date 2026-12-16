import java.util.ArrayList;
import java.util.List;

public class ExactSplit implements SplitStrategy {
  public List<Long> shares(long amount, int count, List<Long> input) {
    if (input.size() != count) throw new IllegalArgumentException("Give one exact share per participant");
    long sum = 0;
    for (long x : input) sum += x;
    if (sum != amount) throw new IllegalArgumentException("Exact shares must add up to " + amount);
    return new ArrayList<>(input);
  }
}
