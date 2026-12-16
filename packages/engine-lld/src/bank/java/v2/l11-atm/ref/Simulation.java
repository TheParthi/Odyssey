import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    BankService bank = new BankService();
    Atm atm = new Atm(bank, new CashDispenser());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "day":
          bank.newDay();
          out.add("new day");
          break;
        case "load":
          atm.cash().load(o.obj("notes"));
          out.add("cash loaded");
          break;
        case "account":
          bank.open(new Account(o.str("card"), o.str("pin"), o.num("balance")));
          out.add("account " + o.str("card"));
          break;
        case "insert":
          out.add(atm.insert(o.str("card")));
          break;
        case "pin":
          out.add(atm.pin(o.str("pin")));
          break;
        case "withdraw": {
          if (!o.has("amount") || !o.isWhole("amount") || o.num("amount") <= 0) throw new IllegalArgumentException("Amount must be a positive whole number");
          out.add(atm.withdraw(o.num("amount")));
          break;
        }
        case "balance":
          out.add(atm.balance());
          break;
        case "eject":
          out.add(atm.eject());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
