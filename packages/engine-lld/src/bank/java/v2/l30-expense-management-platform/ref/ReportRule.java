import java.util.List;

/** A policy over a whole report (not one item): its violations, in order. */
public interface ReportRule {
  List<String> violations(ExpenseReport report);
}
