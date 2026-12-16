import java.util.ArrayList;
import java.util.List;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    Broker b = new Broker();
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "topic":
          out.add(b.createTopic(o.str("name")));
          break;
        case "subscribe":
        {
          List<Op> filters = null;
          if (o.has("filters")) {
            filters = new ArrayList<>();
            for (Object raw : o.list("filters")) filters.add(new Op(raw));
          }
          out.add(b.subscribe(o.str("sub"), o.str("topic"), o.has("filter") ? o.obj("filter") : null, filters, o.has("fromStart") && o.bool("fromStart")));
        }
          break;
        case "publish":
          out.add(b.publish(o.str("topic"), o.str("body"), o.has("attrs") ? o.obj("attrs") : null));
          break;
        case "pull":
          out.add(b.sub(o.str("sub")).pull());
          break;
        case "ack":
          out.add(b.sub(o.str("sub")).ack());
          break;
        case "nack":
          out.add(b.sub(o.str("sub")).nack(b.deadLetters()));
          break;
        case "unsubscribe":
          out.add(b.unsubscribe(o.str("sub")));
          break;
        case "stats":
          out.add(b.sub(o.str("sub")).stats());
          break;
        case "dlq":
          out.add(b.deadLetters().list());
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
