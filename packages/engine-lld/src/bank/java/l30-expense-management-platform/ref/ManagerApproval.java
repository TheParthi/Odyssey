public class ManagerApproval extends ApprovalStep {
  protected String approver(ExpenseReport r) {
    return r.employee.manager == null ? null : r.employee.manager.id;
  }
}
