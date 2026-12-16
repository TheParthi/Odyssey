import java.util.ArrayList;
import java.util.List;

public class EqualSplit implements SplitStrategy {
  public List<Long> shares(long amount, int count, List<Long> input) {
    List<Long> ones = new ArrayList<>();
    for (int i = 0; i < count; i++) ones.add(1L);
    return Spread.spread(amount, ones, count);
  }
}
