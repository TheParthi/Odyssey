// Planted bug: send never checks the opt-out flag, so a user who opted out still receives messages.
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

public class NotificationService {
  private final Map<String, Recipient> recipients = new HashMap<>();
  private final ChannelRegistry registry;

  NotificationService(ChannelRegistry registry) {
    this.registry = registry;
  }

  public void register(Recipient recipient) {
    recipients.put(recipient.id(), recipient);
  }

  public Recipient recipient(String id) {
    Recipient found = recipients.get(id);
    if (found == null) throw new IllegalArgumentException("Unknown user " + id);
    return found;
  }

  public String send(String userId, String text, boolean urgent) {
    if (isBlank(text)) throw new IllegalArgumentException("Message text is empty");
    Recipient recipient = recipient(userId);
    List<Channel> usable = registry.usable(recipient);
    if (usable.isEmpty()) return "undelivered: no working channel";
    List<Channel> chosen = urgent ? usable : usable.subList(0, 1);
    List<String> parts = new ArrayList<>();
    for (Channel channel : chosen) parts.add(channel.deliver(recipient, text));
    return String.join("; ", parts);
  }

  /** Like JavaScript's text.trim() === ''. */
  private static boolean isBlank(String text) {
    for (int i = 0; i < text.length(); i++) {
      char c = text.charAt(i);
      if (!(Character.isWhitespace(c) || Character.isSpaceChar(c) || c == '﻿')) return false;
    }
    return true;
  }
}
