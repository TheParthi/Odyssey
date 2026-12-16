// Planted bug: MealPerDay adds up every meal in the report as if they were all on one day.
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

/** A report-level rule: the meals of one day together may not exceed the limit. */
public class MealPerDay implements ReportRule {
  private final long limit;

  MealPerDay(long limit) {
    this.limit = limit;
  }

  public List<String> violations(ExpenseReport report) {
    Map<Long, Long> byDay = new TreeMap<>();
    for (LineItem i : report.items) if (i.category.equals("meal")) byDay.put(1L, byDay.getOrDefault(i.day, 0L) + i.amount);
    List<String> out = new ArrayList<>();
    for (long sum : byDay.values()) if (sum > limit) out.add("meal " + sum + " over limit " + limit);
    return out;
  }
}
