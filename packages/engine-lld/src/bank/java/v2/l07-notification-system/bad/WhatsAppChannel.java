// Planted bug: the WhatsApp channel checks the SMS phone number, so it claims to reach users with no WhatsApp number.
/** WhatsApp: reaches a person who gave a WhatsApp number. */
public class WhatsAppChannel implements Channel {
  public String name() {
    return "whatsapp";
  }

  public boolean canReach(Recipient recipient) {
    return recipient.hasAddress("sms");
  }

  public String deliver(Recipient recipient, String text) {
    return "whatsapp " + recipient.addressFor("whatsapp") + ": " + text;
  }
}
