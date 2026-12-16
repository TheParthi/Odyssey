import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class Simulation {
  public static List<String> simulate(List<Op> script) {
    ChannelRegistry registry = new ChannelRegistry();
    NotificationService service = new NotificationService(registry);
    List<String> out = new ArrayList<>();
    for (Op o : script) {
      switch (o.op) {
        case "user": {
          Map<String, String> contact = new HashMap<>();
          if (o.has("email")) contact.put("email", o.str("email"));
          if (o.has("phone")) contact.put("sms", o.str("phone"));
          if (o.has("device")) contact.put("push", o.str("device"));
          if (o.has("whatsapp")) contact.put("whatsapp", o.str("whatsapp"));
          List<String> prefer = new ArrayList<>();
          for (String p : o.strings("prefer")) prefer.add(registry.parse(p));
          service.register(new Recipient(o.str("id"), contact, prefer));
          out.add("user " + o.str("id"));
          break;
        }
        case "down":
        case "up":
          registry.setDown(registry.parse(o.str("channel")), o.op.equals("down"));
          out.add(o.str("channel") + " " + o.op);
          break;
        case "optout":
          service.recipient(o.str("user")).optOut();
          out.add(o.str("user") + " opted out");
          break;
        case "send":
          out.add(service.send(o.str("user"), o.str("text"), o.has("urgent") && o.bool("urgent")));
          break;
        default:
          throw new IllegalArgumentException("Unknown operation " + o.op);
      }
    }
    return out;
  }
}
