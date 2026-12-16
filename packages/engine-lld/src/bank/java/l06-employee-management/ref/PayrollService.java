public class PayrollService {
  private final Directory dir;

  PayrollService(Directory dir) {
    this.dir = dir;
  }

  public String raise(String id, double percent) {
    if (percent < -50 || percent > 100) throw new IllegalArgumentException("Raise must be between -50% and 100%");
    Employee employee = dir.get(id);
    // Math.floor(x + 0.5) is how JavaScript's Math.round rounds.
    employee.setSalary((long) Math.floor((employee.salary() * (100 + percent)) / 100 + 0.5));
    return employee.name() + " salary " + employee.salary();
  }

  public String payroll(String dept) {
    long sum = 0;
    for (Employee employee : dir.inDept(dept)) sum += employee.salary();
    return dept + " payroll " + sum;
  }
}
