public class ByPriority implements TaskOrder {
  static int rank(String priority) {
    if (priority.equals("high")) return 0;
    if (priority.equals("medium")) return 1;
    if (priority.equals("low")) return 2;
    return -1;
  }

  public int compare(Task a, Task b) {
    int ra = rank(a.priority);
    int rb = rank(b.priority);
    // An unknown priority compares as equal (JavaScript gets NaN there and falls through).
    if (ra >= 0 && rb >= 0 && ra != rb) return ra - rb;
    if (a.due != b.due) return a.due < b.due ? -1 : 1;
    return a.id.compareTo(b.id);
  }
}
