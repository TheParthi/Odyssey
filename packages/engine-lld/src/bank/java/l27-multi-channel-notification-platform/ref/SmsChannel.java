public class SmsChannel implements Channel {
  public String name() {
    return "sms";
  }

  public String render(String text) {
    return text.length() > 24 ? text.substring(0, 24) + "…" : text;
  }
}
