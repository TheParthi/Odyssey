import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    List<PolicyRule> rules = new ArrayList<>();
    rules.add(new CategoryLimit("lodging", 5000));
    rules.add(new ReceiptRequired(500));
    rules.add(new NotReimbursable("gift"));
    List<ReportRule> reportRules = new ArrayList<>();
    reportRules.add(new MealPerDay(1000));
    ExpenseService svc = new ExpenseService(rules, reportRules);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "employee":
          out.add(svc.addEmployee(o.str("id"), o.has("manager") ? o.str("manager") : null));
          break;
        case "report":
          out.add(svc.newReport(o.str("id"), o.str("employee")));
          break;
        case "item":
          out.add(svc.addItem(o.str("report"), o.str("category"), o.num("amount"), o.isWhole("amount"), o.bool("receipt"), o.has("day") ? o.num("day") : 1));
          break;
        case "submit":
          out.add(svc.submit(o.str("report")));
          break;
        case "approve":
          out.add(svc.approve(o.str("report"), o.str("by")));
          break;
        case "reject":
          out.add(svc.reject(o.str("report"), o.str("by"), o.str("reason")));
          break;
        case "reimburse":
          out.add(svc.reimburse());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
