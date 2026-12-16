public class NotReimbursable implements PolicyRule {
  private final String category;

  NotReimbursable(String category) {
    this.category = category;
  }

  public String violation(LineItem item) {
    return item.category.equals(category) ? item.category + " is not reimbursable" : null;
  }
}
