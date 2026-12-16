public class FinanceApproval extends ApprovalStep {
  protected String approver(ExpenseReport r) {
    return r.total() > 5000 ? "finance" : null;
  }
}
