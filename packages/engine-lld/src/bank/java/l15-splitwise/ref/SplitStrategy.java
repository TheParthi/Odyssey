import java.util.List;

public interface SplitStrategy {
  List<Long> shares(long amount, int count, List<Long> input);
}
