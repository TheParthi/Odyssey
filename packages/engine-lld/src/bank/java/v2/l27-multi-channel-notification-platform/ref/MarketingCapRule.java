import java.util.HashMap;
import java.util.Map;

public class MarketingCapRule implements SendRule {
  private final Map<String, Long> counts = new HashMap<>();
  private final long perDay;

  MarketingCapRule(long perDay) {
    this.perDay = perDay;
  }

  private String key(Notification n) {
    return n.user.id + "|" + n.day();
  }

  private long count(Notification n) {
    Long c = counts.get(key(n));
    return c == null ? 0 : c;
  }

  public Verdict check(Notification n) {
    if (!n.is(Notification.MARKETING)) return null;
    return count(n) >= perDay ? Verdict.drop("marketing cap " + perDay + " per day reached") : null;
  }

  public void accepted(Notification n) {
    if (n.is(Notification.MARKETING)) counts.put(key(n), count(n) + 1);
  }
}
