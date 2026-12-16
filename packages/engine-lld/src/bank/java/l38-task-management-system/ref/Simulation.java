import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    ActivityLog log = new ActivityLog();
    List<TaskListener> listeners = new ArrayList<>();
    listeners.add(log);
    TaskBoard board = new TaskBoard(log, listeners);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "create":
          out.add(board.create(o.str("id"), o.str("title"), o.str("creator"), o.str("priority"), o.num("due"), o.isWhole("due"), o.strings("dependsOn")));
          break;
        case "assign":
          out.add(board.assign(o.str("task"), o.str("to"), o.str("by")));
          break;
        case "move":
          out.add(board.move(o.str("task"), o.str("to"), o.str("by")));
          break;
        case "list": {
          String assignee = o.has("assignee") ? o.str("assignee") : null;
          String status = o.has("status") ? o.str("status") : null;
          boolean byDue = o.has("sort") && o.str("sort").equals("due");
          out.add(board.list(assignee, status, byDue ? new ByDue() : new ByPriority()));
          break;
        }
        case "overdue":
          out.add(board.overdue(o.num("day")));
          break;
        case "history":
          out.add(board.history(o.str("task")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
