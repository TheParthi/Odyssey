import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Directory dir = new Directory();
    OrgService org = new OrgService(dir);
    PayrollService pay = new PayrollService(dir);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "hire":
          dir.add(new Employee(o.str("id"), o.str("name"), o.str("dept"), o.num("salary"), o.has("manager") ? o.str("manager") : null));
          out.add("hired " + o.str("name"));
          break;
        case "chain":
          out.add(org.chain(o.str("id")));
          break;
        case "reports":
          out.add(org.reports(o.str("id")));
          break;
        case "payroll":
          out.add(pay.payroll(o.str("dept")));
          break;
        case "bonus":
          out.add(pay.bonus(o.str("id"), o.dbl("amount")));
          break;
        case "raise":
          out.add(pay.raise(o.str("id"), o.dbl("percent")));
          break;
        case "move":
          out.add(org.move(o.str("id"), o.str("manager")));
          break;
        case "fire":
          out.add(org.fire(o.str("id")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
