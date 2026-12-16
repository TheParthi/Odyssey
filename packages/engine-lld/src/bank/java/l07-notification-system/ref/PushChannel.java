public class PushChannel implements Channel {
  public String name() {
    return "push";
  }

  public boolean canReach(Recipient recipient) {
    return recipient.hasAddress("push");
  }

  public String deliver(Recipient recipient, String text) {
    return "push " + recipient.addressFor("push") + ": " + text;
  }
}
