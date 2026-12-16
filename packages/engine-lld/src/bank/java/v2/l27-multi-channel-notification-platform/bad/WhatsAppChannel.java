// Planted bug: the WhatsApp channel was copied from the SMS channel and still cuts the text to 24 characters.
public class WhatsAppChannel implements Channel {
  public String name() {
    return "whatsapp";
  }

  public String render(String text) {
    return "WA: " + (text.length() > 24 ? text.substring(0, 24) + "…" : text);
  }
}
