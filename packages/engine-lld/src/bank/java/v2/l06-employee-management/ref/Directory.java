import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public class Directory {
  private final Map<String, Employee> staff = new LinkedHashMap<>();

  public void add(Employee employee) {
    if (staff.containsKey(employee.id())) throw new IllegalArgumentException("Employee " + employee.id() + " already exists");
    if (employee.hasManager()) get(employee.managerId());
    staff.put(employee.id(), employee);
  }

  public Employee get(String id) {
    Employee employee = staff.get(id);
    if (employee == null) throw new IllegalArgumentException("Unknown employee " + id);
    return employee;
  }

  public void remove(String id) {
    staff.remove(id);
  }

  public List<Employee> directReports(String id) {
    List<Employee> reports = new ArrayList<>();
    for (Employee employee : staff.values()) if (employee.hasManager() && employee.managerId().equals(id)) reports.add(employee);
    return reports;
  }

  public List<Employee> inDept(String dept) {
    List<Employee> members = new ArrayList<>();
    for (Employee employee : staff.values()) if (employee.dept().equals(dept)) members.add(employee);
    return members;
  }
}
