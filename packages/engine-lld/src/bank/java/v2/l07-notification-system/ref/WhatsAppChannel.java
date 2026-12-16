/** WhatsApp: reaches a person who gave a WhatsApp number. */
public class WhatsAppChannel implements Channel {
  public String name() {
    return "whatsapp";
  }

  public boolean canReach(Recipient recipient) {
    return recipient.hasAddress("whatsapp");
  }

  public String deliver(Recipient recipient, String text) {
    return "whatsapp " + recipient.addressFor("whatsapp") + ": " + text;
  }
}
