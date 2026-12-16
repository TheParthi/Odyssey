import java.util.Collections;
import java.util.List;
import java.util.Map;

public class Recipient {
  private boolean optedOut = false;
  private final String id;
  /** Channel name → address, only for the channels this person can be reached on. */
  private final Map<String, String> contact;
  private final List<String> prefer;

  Recipient(String id, Map<String, String> contact, List<String> prefer) {
    this.id = id;
    this.contact = contact;
    this.prefer = prefer;
  }

  public String id() { return id; }
  public List<String> prefer() { return Collections.unmodifiableList(prefer); }
  public boolean hasAddress(String channel) { return contact.containsKey(channel); }
  /** The address for a channel, or "" when there is none. */
  public String addressFor(String channel) {
    String address = contact.get(channel);
    return address == null ? "" : address;
  }
  public boolean isOptedOut() { return optedOut; }
  void optOut() { optedOut = true; }
}
