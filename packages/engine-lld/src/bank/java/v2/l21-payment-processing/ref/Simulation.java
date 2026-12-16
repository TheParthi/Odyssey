import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    GatewayRegistry gateways = new GatewayRegistry();
    PaymentProcessor processor = new PaymentProcessor(gateways);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "wallet": {
          double amount = o.dbl("amount");
          if (!PaymentProcessor.isInteger(amount) || amount < 0) throw new IllegalArgumentException("Top-up must be a whole number of at least 0");
          out.add(o.str("customer") + " wallet " + gateways.wallet.topUp(o.str("customer"), (long) amount));
          break;
        }
        case "outage":
          gateways.setDown(o.str("method"), o.bool("down"));
          out.add(o.str("method") + " " + (o.bool("down") ? "down" : "up"));
          break;
        case "flag":
          out.add(processor.flag(o.raw("customer")));
          break;
        case "pay":
          out.add(processor.pay(o.str("key"), o.str("customer"), o.dbl("amount"), o.str("method")));
          break;
        case "refund":
          out.add(processor.refund(o.str("payment"), o.dbl("amount")));
          break;
        case "status":
          out.add(processor.status(o.str("payment")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
