// Planted bug: the assignee can approve their own review, because the approval check reuses canBeChangedBy instead of canApprove.
import java.util.ArrayList;
import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class TaskBoard {
  // Which moves are legal from each status.
  private static final Map<Task.Status, List<Task.Status>> MOVES = new LinkedHashMap<>();

  static {
    MOVES.put(Task.Status.TODO, Arrays.asList(Task.Status.IN_PROGRESS));
    MOVES.put(Task.Status.IN_PROGRESS, Arrays.asList(Task.Status.TODO, Task.Status.IN_REVIEW, Task.Status.DONE));
    MOVES.put(Task.Status.IN_REVIEW, Arrays.asList(Task.Status.DONE, Task.Status.IN_PROGRESS));
    MOVES.put(Task.Status.DONE, Arrays.asList(Task.Status.TODO));
  }

  private final ActivityLog log;
  private final List<TaskListener> listeners;
  private final List<Task> tasks = new ArrayList<>();

  TaskBoard(ActivityLog log, List<TaskListener> listeners) {
    this.log = log;
    this.listeners = listeners;
  }

  String create(String id, String title, String creator, String priority, long due, boolean dueWhole, List<String> deps) {
    for (Task x : tasks) if (x.id.equals(id)) throw new IllegalArgumentException("Duplicate task " + id);
    if (!dueWhole || due < 0) throw new IllegalArgumentException("Due day must be a whole number");
    // Dependencies must already exist, so a cycle can never be created.
    List<Task> depTasks = new ArrayList<>();
    for (String d : deps) depTasks.add(task(d));
    Task t = new Task(id, title, creator, priority, due, depTasks);
    tasks.add(t);
    emit(t, "created by " + creator);
    return id + ": " + title + " (" + priority + ", due " + due + ")" + (deps.size() > 0 ? " after " + String.join(", ", deps) : "");
  }

  String assign(String id, String to, String by) {
    Task t = task(id);
    if (!by.equals(t.creator)) return "refused: only " + t.creator + " can assign " + id;
    t.assignee = to;
    emit(t, by + ": assigned to " + to);
    return id + " assigned to " + to;
  }

  String move(String id, String target, String by) {
    Task.Status to = Task.Status.parse(target);
    if (to == null) throw new IllegalArgumentException("Unknown status " + target);
    Task t = task(id);
    if (!t.canBeChangedBy(by)) return "refused: " + by + " cannot change " + id;
    if (!MOVES.get(t.status).contains(to)) return "refused: " + id + " cannot go from " + t.status + " to " + to;
    if (t.status == Task.Status.IN_REVIEW && to == Task.Status.DONE && !t.canBeChangedBy(by)) return "refused: only " + t.creator + " can approve " + id;
    Task blocker = t.waitingFor();
    if (to == Task.Status.IN_PROGRESS && blocker != null) return "refused: " + id + " waits for " + blocker.id;
    Task.Status from = t.status;
    t.status = to;
    emit(t, by + ": " + from + " → " + to);
    List<String> parts = new ArrayList<>();
    parts.add(id + ": " + from + " → " + to);
    if (to == Task.Status.DONE) {
      for (Task x : tasks) if (x.status == Task.Status.TODO && x.dependsOn.contains(t) && x.waitingFor() == null) parts.add(x.id + " unblocked");
    }
    return String.join(" | ", parts);
  }

  /** assignee and status may be null, meaning "any". */
  String list(String assignee, String status, TaskOrder order) {
    List<Task> hits = new ArrayList<>();
    for (Task x : tasks) if ((assignee == null || assignee.equals(x.assignee)) && (status == null || x.status.toString().equals(status))) hits.add(x);
    if (hits.isEmpty()) return "no tasks";
    hits.sort((a, b) -> order.compare(a, b));
    List<String> parts = new ArrayList<>();
    for (Task x : hits) parts.add(x.summary());
    return String.join(", ", parts);
  }

  String overdue(long day) {
    List<Task> late = new ArrayList<>();
    for (Task x : tasks) if (x.status != Task.Status.DONE && x.due < day) late.add(x);
    ByDue byDue = new ByDue();
    late.sort((a, b) -> byDue.compare(a, b));
    if (late.isEmpty()) return "nothing overdue on day " + day;
    List<String> parts = new ArrayList<>();
    for (Task x : late) parts.add(x.id + " (due " + x.due + ")");
    return "overdue on day " + day + ": " + String.join(", ", parts);
  }

  String history(String id) {
    Task t = task(id);
    return id + ": " + String.join("; ", log.of(t));
  }

  void emit(Task t, String entry) {
    for (TaskListener l : listeners) l.onChange(t, entry);
  }

  Task task(String id) {
    for (Task y : tasks) if (y.id.equals(id)) return y;
    throw new IllegalArgumentException("Unknown task " + id);
  }
}
