public class CfoApproval extends ApprovalStep {
  protected String approver(ExpenseReport r) {
    return r.total() > 20000 ? "cfo" : null;
  }
}
