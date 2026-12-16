public class EmailChannel implements Channel {
  public String name() {
    return "email";
  }

  public boolean canReach(Recipient recipient) {
    return recipient.hasAddress("email");
  }

  public String deliver(Recipient recipient, String text) {
    return "email " + recipient.addressFor("email") + ": " + text;
  }
}
