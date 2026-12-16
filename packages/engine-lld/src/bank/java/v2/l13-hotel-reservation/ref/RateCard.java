import java.util.HashSet;
import java.util.Set;

public class RateCard {
  /** The days whose night costs 20% more. */
  private final Set<Long> weekend = new HashSet<>();

  void addWeekend(long day) { weekend.add(day); }
  String parse(String type) {
    if (!type.equals("single") && !type.equals("double") && !type.equals("suite")) throw new IllegalArgumentException("Unknown room type " + type);
    return type;
  }

  long rate(String type) {
    if (type.equals("single")) return 100;
    if (type.equals("double")) return 150;
    return 300;
  }

  /** The price of one night: a weekend night is a fifth more. */
  long price(String type, long night) {
    long base = rate(type);
    return weekend.contains(night) ? base * 6 / 5 : base;
  }

  long stay(String type, long from, long to) {
    long total = 0;
    for (long night = from; night < to; night++) total += price(type, night);
    return total;
  }
}
