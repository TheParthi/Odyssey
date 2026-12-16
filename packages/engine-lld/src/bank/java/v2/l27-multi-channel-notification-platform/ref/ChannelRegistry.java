import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class ChannelRegistry {
  private final Map<String, Channel> channels = new LinkedHashMap<>();
  private final Set<String> down = new LinkedHashSet<>();

  ChannelRegistry() {
    Channel[] all = {new EmailChannel(), new SmsChannel(), new PushChannel(), new WhatsAppChannel()};
    for (Channel c : all) channels.put(c.name(), c);
  }

  public Channel get(String name) {
    Channel c = channels.get(name);
    if (c == null) throw new IllegalArgumentException("Unknown channel " + name);
    return c;
  }

  public void setDown(String name, boolean isDown) {
    get(name);
    if (isDown) down.add(name);
    else down.remove(name);
  }

  public List<Channel> reachable(List<String> names) {
    List<Channel> out = new ArrayList<>();
    for (String n : names) if (!down.contains(n)) out.add(get(n));
    return out;
  }
}
