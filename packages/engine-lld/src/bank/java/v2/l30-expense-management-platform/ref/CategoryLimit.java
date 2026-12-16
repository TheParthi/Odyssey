public class CategoryLimit implements PolicyRule {
  private final String category;
  private final long limit;

  CategoryLimit(String category, long limit) {
    this.category = category;
    this.limit = limit;
  }

  public String violation(LineItem item) {
    return item.category.equals(category) && item.amount > limit ? item.category + " " + item.amount + " over limit " + limit : null;
  }
}
