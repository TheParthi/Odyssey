import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    ExpenseManager m = new ExpenseManager();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "user":
          m.addUser(o.str("id"));
          out.add("user " + o.str("id"));
          break;
        case "expense":
          out.add(m.expense(o.str("paidBy"), o.dbl("amount"), o.str("split"), o.strings("among"), o.has("shares") ? o.nums("shares") : new ArrayList<Long>()));
          break;
        case "settle":
          out.add(m.settle(o.str("from"), o.str("to"), o.num("amount")));
          break;
        case "balances":
          out.add(m.balances());
          break;
        case "simplify":
          out.add(m.simplify());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
