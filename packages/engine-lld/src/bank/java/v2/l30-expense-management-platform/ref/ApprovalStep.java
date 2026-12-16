import java.util.ArrayList;
import java.util.List;

/** Chain of Responsibility that builds the approval route: each link adds its approver if it applies. */
public abstract class ApprovalStep {
  private ApprovalStep next = null;

  public ApprovalStep then(ApprovalStep n) {
    next = n;
    return n;
  }

  public List<String> route(ExpenseReport r) {
    List<String> out = new ArrayList<>();
    String mine = approver(r);
    if (mine != null) out.add(mine);
    if (next != null) out.addAll(next.route(r));
    return out;
  }

  protected abstract String approver(ExpenseReport r);
}
