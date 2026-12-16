import java.util.HashMap;
import java.util.Map;

public class PayrollService {
  private final Directory dir;
  private final Map<String, Compensation> comp = new HashMap<>();

  PayrollService(Directory dir) {
    this.dir = dir;
  }

  public String bonus(String id, double amount) {
    if (amount != Math.floor(amount) || amount <= 0) throw new IllegalArgumentException("Bonus must be a positive whole number");
    Employee employee = dir.get(id);
    Compensation c = comp.get(id);
    if (c == null) {
      c = new Compensation();
      comp.put(id, c);
    }
    c.addBonus((long) amount);
    return employee.name() + " bonus " + (long) amount;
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
    for (Employee employee : dir.inDept(dept)) {
      Compensation c = comp.get(employee.id());
      sum += employee.salary() + (c == null ? 0 : c.bonusTotal());
    }
    return dept + " payroll " + sum;
  }
}
