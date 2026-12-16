// Planted bug: firing a top-level manager who still has reports is not refused, so those reports are left with no manager.
import java.util.ArrayList;
import java.util.List;

public class OrgService {
  private final Directory dir;

  OrgService(Directory dir) {
    this.dir = dir;
  }

  private Employee managerOf(Employee employee) {
    return employee.hasManager() ? dir.get(employee.managerId()) : null;
  }

  public String chain(String id) {
    List<String> names = new ArrayList<>();
    for (Employee current = dir.get(id); current != null; current = managerOf(current)) names.add(current.name());
    return String.join(" → ", names);
  }

  public String reports(String id) {
    List<String> names = new ArrayList<>();
    for (Employee report : dir.directReports(id)) names.add(report.name());
    return dir.get(id).name() + " manages: " + (names.isEmpty() ? "nobody" : String.join(", ", names));
  }

  public String move(String id, String managerId) {
    Employee employee = dir.get(id);
    Employee manager = dir.get(managerId);
    // Walking up from the new manager must never reach the employee being moved.
    for (Employee current = manager; current != null; current = managerOf(current)) {
      if (current.id().equals(id)) return "refused: " + employee.name() + " cannot report to " + manager.name() + " (would create a cycle)";
    }
    employee.setManagerId(managerId);
    return employee.name() + " now reports to " + manager.name();
  }

  public String fire(String id) {
    Employee employee = dir.get(id);
    List<Employee> reports = dir.directReports(id);
    for (Employee report : reports) report.setManagerId(employee.managerId());
    dir.remove(id);
    return "fired " + employee.name() + "; " + reports.size() + " report" + (reports.size() == 1 ? "" : "s") + " moved" + (employee.hasManager() ? " to " + dir.get(employee.managerId()).name() : "");
  }
}
