public class ByDue implements TaskOrder {
  public int compare(Task a, Task b) {
    if (a.due != b.due) return a.due < b.due ? -1 : 1;
    return a.id.compareTo(b.id);
  }
}
