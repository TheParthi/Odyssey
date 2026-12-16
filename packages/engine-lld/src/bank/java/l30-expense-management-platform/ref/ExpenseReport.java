import java.util.ArrayList;
import java.util.List;

public class ExpenseReport {
  /** A report's life: draft, then submitted, approved and paid. Prints in lower case. */
  enum State {
    DRAFT("draft"), SUBMITTED("submitted"), APPROVED("approved"), PAID("paid");

    private final String label;

    State(String label) {
      this.label = label;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  State state = State.DRAFT;
  final List<LineItem> items = new ArrayList<>();
  List<String> route = new ArrayList<>();
  final String id;
  final Employee employee;

  ExpenseReport(String id, Employee employee) {
    this.id = id;
    this.employee = employee;
  }

  public long total() {
    long s = 0;
    for (LineItem i : items) s += i.amount;
    return s;
  }

  /** The next approver, or null. */
  public String waitingFor() {
    return route.isEmpty() ? null : route.get(0);
  }
}
