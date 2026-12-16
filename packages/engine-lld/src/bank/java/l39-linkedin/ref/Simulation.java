import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Network net = new Network(new FirstDegreeOnly(), new MutualConnections());
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "join":
          out.add(net.join(o.str("id"), o.strings("skills")));
          break;
        case "request":
          out.add(net.request(o.str("from"), o.str("to")));
          break;
        case "accept":
          out.add(net.accept(o.str("from"), o.str("to")));
          break;
        case "degree":
          out.add(net.degree(o.str("from"), o.str("to")));
          break;
        case "suggest":
          out.add(net.suggest(o.str("user")));
          break;
        case "message":
          out.add(net.message(o.str("from"), o.str("to"), o.str("text")));
          break;
        case "endorse":
          out.add(net.endorse(o.str("by"), o.str("user"), o.str("skill")));
          break;
        case "profile":
          out.add(net.profile(o.str("user")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
