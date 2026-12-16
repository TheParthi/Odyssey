import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

public class ChannelRegistry {
  private final Map<String, Channel> channels = new LinkedHashMap<>();
  private final Set<String> down = new HashSet<>();

  ChannelRegistry() {
    channels.put("email", new EmailChannel());
    channels.put("sms", new SmsChannel());
    channels.put("push", new PushChannel());
    channels.put("whatsapp", new WhatsAppChannel());
  }

  public String parse(String name) {
    if (!channels.containsKey(name)) throw new IllegalArgumentException("Unknown channel " + name);
    return name;
  }

  public void setDown(String name, boolean isDown) {
    if (isDown) down.add(name);
    else down.remove(name);
  }

  /** Working channels that can reach this recipient, in the recipient's order of preference. */
  public List<Channel> usable(Recipient recipient) {
    List<Channel> working = new ArrayList<>();
    for (String name : recipient.prefer()) {
      Channel channel = channels.get(name);
      if (channel != null && !down.contains(name) && channel.canReach(recipient)) working.add(channel);
    }
    return working;
  }
}
