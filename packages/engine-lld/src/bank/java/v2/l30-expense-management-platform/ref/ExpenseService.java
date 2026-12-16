import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class ExpenseService {
  static final List<String> CATEGORIES = Arrays.asList("meal", "travel", "lodging", "gift");

  private final Map<String, Employee> employees = new HashMap<>();
  private final Map<String, ExpenseReport> reports = new LinkedHashMap<>();
  private final ApprovalStep chain = new ManagerApproval();
  private final List<PolicyRule> rules;

  private final List<ReportRule> reportRules;

  ExpenseService(List<PolicyRule> rules, List<ReportRule> reportRules) {
    this.rules = rules;
    this.reportRules = reportRules;
    chain.then(new FinanceApproval()).then(new CfoApproval());
  }

  public String addEmployee(String id, String managerId) {
    if (employees.containsKey(id)) throw new IllegalArgumentException("Duplicate employee " + id);
    Employee manager = managerId == null ? null : employee(managerId);
    Employee e = new Employee(id, manager);
    employees.put(id, e);
    return e.describe();
  }

  public String newReport(String id, String employeeId) {
    if (reports.containsKey(id)) throw new IllegalArgumentException("Duplicate report " + id);
    reports.put(id, new ExpenseReport(id, employee(employeeId)));
    return id + " draft for " + employeeId;
  }

  public String addItem(String id, String category, long amount, boolean whole, boolean receipt, long day) {
    if (!CATEGORIES.contains(category)) throw new IllegalArgumentException("Unknown category " + category);
    if (!whole || amount < 1) throw new IllegalArgumentException("Amount must be a positive whole number");
    ExpenseReport r = report(id);
    if (r.state != ExpenseReport.State.DRAFT) return "refused: " + id + " is " + r.state + "; only drafts can change";
    r.items.add(new LineItem(category, amount, receipt, day));
    return id + ": " + category + " " + amount + " " + (receipt ? "with" : "without") + " receipt — total " + r.total();
  }

  public String submit(String id) {
    ExpenseReport r = report(id);
    if (r.state != ExpenseReport.State.DRAFT) return "refused: " + id + " is " + r.state;
    if (r.items.isEmpty()) return "refused: " + id + " has no items";
    List<String> problems = new ArrayList<>();
    for (ReportRule rule : reportRules) problems.addAll(rule.violations(r));
    for (LineItem i : r.items) {
      for (PolicyRule rule : rules) {
        String v = rule.violation(i);
        if (v != null) problems.add(v);
      }
    }
    if (!problems.isEmpty()) return "refused: " + id + " — " + String.join("; ", problems);
    // Nobody approves their own expenses.
    List<String> route = new ArrayList<>();
    for (String a : chain.route(r)) if (!a.equals(r.employee.id)) route.add(a);
    r.route = route;
    r.state = route.isEmpty() ? ExpenseReport.State.APPROVED : ExpenseReport.State.SUBMITTED;
    String text = route.isEmpty() ? "none — approved" : String.join(" → ", route);
    return id + " submitted (total " + r.total() + "); approvals: " + text;
  }

  private static String orUnknown(String s) {
    return s == null ? "?" : s;
  }

  public String approve(String id, String by) {
    ExpenseReport r = report(id);
    if (r.state != ExpenseReport.State.SUBMITTED) return "refused: " + id + " is " + r.state;
    if (!by.equals(r.waitingFor())) return "refused: " + id + " is waiting for " + orUnknown(r.waitingFor()) + ", not " + by;
    r.route.remove(0);
    if (r.route.isEmpty()) {
      r.state = ExpenseReport.State.APPROVED;
      return id + " approved by " + by + "; fully approved";
    }
    return id + " approved by " + by + "; next " + orUnknown(r.waitingFor());
  }

  public String reject(String id, String by, String reason) {
    ExpenseReport r = report(id);
    if (r.state != ExpenseReport.State.SUBMITTED) return "refused: " + id + " is " + r.state;
    if (!by.equals(r.waitingFor())) return "refused: " + id + " is waiting for " + orUnknown(r.waitingFor()) + ", not " + by;
    // Back to draft: the employee fixes it and the whole route starts again.
    r.state = ExpenseReport.State.DRAFT;
    r.route = new ArrayList<>();
    return id + " returned to " + r.employee.id + " by " + by + ": " + reason;
  }

  public String reimburse() {
    List<ExpenseReport> due = new ArrayList<>();
    for (ExpenseReport r : reports.values()) if (r.state == ExpenseReport.State.APPROVED) due.add(r);
    if (due.isEmpty()) return "nothing to reimburse";
    Map<String, List<ExpenseReport>> byEmployee = new LinkedHashMap<>();
    for (ExpenseReport r : due) {
      r.state = ExpenseReport.State.PAID;
      List<ExpenseReport> list = byEmployee.get(r.employee.id);
      if (list == null) {
        list = new ArrayList<>();
        byEmployee.put(r.employee.id, list);
      }
      list.add(r);
    }
    List<String> parts = new ArrayList<>();
    for (Map.Entry<String, List<ExpenseReport>> e : byEmployee.entrySet()) {
      long sum = 0;
      List<String> ids = new ArrayList<>();
      for (ExpenseReport r : e.getValue()) {
        sum += r.total();
        ids.add(r.id);
      }
      parts.add("paid " + e.getKey() + " " + sum + " (" + String.join(", ", ids) + ")");
    }
    return String.join("; ", parts);
  }

  private Employee employee(String id) {
    Employee e = employees.get(id);
    if (e == null) throw new IllegalArgumentException("Unknown employee " + id);
    return e;
  }

  private ExpenseReport report(String id) {
    ExpenseReport r = reports.get(id);
    if (r == null) throw new IllegalArgumentException("Unknown report " + id);
    return r;
  }
}
