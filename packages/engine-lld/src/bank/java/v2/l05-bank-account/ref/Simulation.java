import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Bank bank = new Bank();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "open":
          out.add(bank.open(o.str("id"), o.has("premium") && o.bool("premium")));
          break;
        case "deposit":
          out.add(bank.deposit(o.str("id"), o.dbl("amount")));
          break;
        case "withdraw":
          out.add(bank.withdraw(o.str("id"), o.dbl("amount")));
          break;
        case "transfer":
          out.add(bank.transfer(o.str("from"), o.str("to"), o.dbl("amount")));
          break;
        case "reverse":
          out.add(bank.reverse(o.str("tx")));
          break;
        case "balance":
          out.add(bank.balance(o.str("id")));
          break;
        case "audit":
          out.add(bank.audit());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
