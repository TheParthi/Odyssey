import java.util.ArrayList;
import java.util.List;

public class DailyRate implements PriceQuote {
  private final String type;

  DailyRate(String type) {
    this.type = type;
  }

  /** Daily rates: economy 40, suv 70, luxury 150. */
  static long daily(String type) {
    if (type.equals("economy")) return 40;
    if (type.equals("suv")) return 70;
    return 150;
  }

  static String carType(String s) {
    if (!s.equals("economy") && !s.equals("suv") && !s.equals("luxury")) throw new IllegalArgumentException("Unknown car type " + s);
    return s;
  }

  public long cost(long days) {
    return daily(type) * days;
  }

  public List<String> parts(long days) {
    List<String> out = new ArrayList<>();
    out.add(type + " " + cost(days));
    return out;
  }
}
