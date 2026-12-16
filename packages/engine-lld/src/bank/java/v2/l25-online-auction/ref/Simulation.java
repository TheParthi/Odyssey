import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    List<AuctionListener> listeners = new ArrayList<>();
    listeners.add(new OutbidNotifier());
    AuctionHouse house = new AuctionHouse(listeners, new AntiSnipe(5));
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "list": {
          Auction a = new Auction(o.str("id"), o.str("seller"), o.str("item"), o.dbl("start"), o.dbl("step"), o.dbl("reserve"), o.dbl("opensAt"), o.dbl("closesAt"));
          if (o.has("charity") && o.bool("charity")) a.policy = new NoExtension();
          out.add(house.list(a));
          break;
        }
        case "bid":
          out.add(house.bid(o.str("auction"), o.str("bidder"), o.dbl("max"), o.dbl("at")));
          break;
        case "tick":
          out.add(house.tick(o.dbl("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
