/** One way of reaching a recipient. */
public interface Channel {
  String name();
  boolean canReach(Recipient recipient);
  String deliver(Recipient recipient, String text);
}
