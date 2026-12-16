import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    RoutingStrategy all = new AllReachable();
    RoutingStrategy first = new FirstReachable();
    List<SendRule> rules = new ArrayList<>();
    rules.add(new OptOutRule());
    rules.add(new MarketingCapRule(2));
    rules.add(new QuietHoursRule());
    Map<String, RoutingStrategy> routing = new HashMap<>();
    routing.put(Notification.SECURITY, all);
    routing.put("transactional", first);
    routing.put(Notification.MARKETING, first);
    NotificationService svc = new NotificationService(new ChannelRegistry(), rules, routing);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "template":
          out.add(svc.addTemplate(new Template(o.str("event"), o.str("category"), o.str("text"))));
          break;
        case "user": {
          long[] quiet = null;
          if (o.has("quiet")) {
            List<Long> q = o.nums("quiet");
            if (q.size() < 2) throw new IllegalArgumentException("Quiet hours need a start and an end");
            quiet = new long[] {q.get(0), q.get(1)};
          }
          out.add(svc.addUser(new UserProfile(o.str("id"), o.strings("channels"), quiet, new LinkedHashSet<>(o.strings("optOut")))));
          break;
        }
        case "outage": {
          boolean down = o.bool("down");
          svc.registry().setDown(o.str("channel"), down);
          out.add(o.str("channel") + " " + (down ? "down" : "up"));
          break;
        }
        case "send":
          out.add(svc.send(o.str("key"), o.str("user"), o.str("event"), o.obj("data"), o.num("at")));
          break;
        case "tick":
          out.add(svc.tick(o.num("at")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
