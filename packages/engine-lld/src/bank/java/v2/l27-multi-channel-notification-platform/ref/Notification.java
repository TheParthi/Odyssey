public class Notification {
  static final String SECURITY = "security";
  static final String MARKETING = "marketing";

  final String id;
  final UserProfile user;
  final String category;
  final String text;
  final long at;

  Notification(String id, UserProfile user, String category, String text, long at) {
    this.id = id;
    this.user = user;
    this.category = category;
    this.text = text;
    this.at = at;
  }

  boolean is(String c) {
    return category.equals(c);
  }

  public long day() {
    return Math.floorDiv(at, UserProfile.DAY);
  }
}
