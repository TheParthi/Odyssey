import java.util.List;

public class Task {
  /** The fixed set of statuses a task moves through; prints as its label. */
  enum Status {
    TODO("todo"),
    IN_PROGRESS("in-progress"),
    IN_REVIEW("in-review"),
    DONE("done");

    private final String label;

    Status(String label) {
      this.label = label;
    }

    /** The status with this label, or null when there is none. */
    static Status parse(String label) {
      for (Status s : values()) if (s.label.equals(label)) return s;
      return null;
    }

    @Override
    public String toString() {
      return label;
    }
  }

  final String id;
  private final String title;
  final String creator;
  final String priority;
  final long due;
  final List<Task> dependsOn;
  Status status = Status.TODO;
  String assignee = null;

  Task(String id, String title, String creator, String priority, long due, List<Task> dependsOn) {
    this.id = id;
    this.title = title;
    this.creator = creator;
    this.priority = priority;
    this.due = due;
    this.dependsOn = dependsOn;
  }

  /** Approving a review is the creator's call alone. */
  boolean canApprove(String user) {
    return user.equals(creator);
  }

  boolean canBeChangedBy(String user) {
    return user.equals(creator) || user.equals(assignee);
  }

  /** The first dependency not yet done, or null. */
  Task waitingFor() {
    for (Task d : dependsOn) if (d.status != Status.DONE) return d;
    return null;
  }

  String summary() {
    return id + " [" + status + ", " + priority + ", due " + due + "]";
  }
}
