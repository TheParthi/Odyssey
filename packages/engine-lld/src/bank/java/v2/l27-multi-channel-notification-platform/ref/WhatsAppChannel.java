public class WhatsAppChannel implements Channel {
  public String name() {
    return "whatsapp";
  }

  public String render(String text) {
    return "WA: " + text;
  }
}
