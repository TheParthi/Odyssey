import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    WalletService svc = new WalletService();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "open":
          out.add(svc.open(o.str("user"), o.str("kyc")));
          break;
        case "kyc":
          out.add(svc.setKyc(o.str("user"), o.str("level")));
          break;
        case "topup":
          out.add(svc.topUp(o.str("id"), o.str("user"), o.num("amount"), o.isWhole("amount")));
          break;
        case "transfer":
          out.add(svc.transfer(o.str("id"), o.str("from"), o.str("to"), o.num("amount"), o.isWhole("amount"), o.num("day")));
          break;
        case "withdraw":
          out.add(svc.withdraw(o.str("id"), o.str("user"), o.num("amount"), o.isWhole("amount")));
          break;
        case "reverse":
          out.add(svc.reverse(o.str("id")));
          break;
        case "statement":
          out.add(svc.statement(o.str("user")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
