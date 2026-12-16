/** SMS has a hard length limit, so the channel, not the caller, shortens the text. */
public class SmsChannel implements Channel {
  private static final int LIMIT = 30;

  public String name() {
    return "sms";
  }

  public boolean canReach(Recipient recipient) {
    return recipient.hasAddress("sms");
  }

  public String deliver(Recipient recipient, String text) {
    String body = text.length() <= LIMIT ? text : text.substring(0, LIMIT - 1) + "…";
    return "sms " + recipient.addressFor("sms") + ": " + body;
  }
}
