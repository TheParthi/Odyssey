// Planted bug: a second bonus replaces the first instead of adding to it.
import java.util.ArrayList;
import java.util.List;

/** The bonus components paid to one employee this month. */
public class Compensation {
  private final List<Long> bonuses = new ArrayList<>();

  public void addBonus(long amount) {
    bonuses.clear();
    bonuses.add(amount);
  }

  public long bonusTotal() {
    long sum = 0;
    for (long b : bonuses) sum += b;
    return sum;
  }
}
